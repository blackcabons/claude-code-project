#!/usr/bin/env python3
"""YouTube 영상 보기: 링크 하나로 영상 정보 + 제미나이 영상 이해 결과를 가져온다.

사용법:
  python3 watch.py <유튜브 링크 또는 영상 ID> [--mode summary|benchmark|transcript] [--out 파일.md]

API 키는 코드에 넣지 않는다. 클라우드 환경의 네트워크 시크릿이 요청에 자동으로 붙인다.
  - www.googleapis.com          헤더 X-Goog-Api-Key  (YouTube Data API v3)
  - generativelanguage.googleapis.com  헤더 x-goog-api-key (Gemini API)
로컬 PC에서 쓸 때는 환경 변수 YOUTUBE_API_KEY, GEMINI_API_KEY 를 대신 읽는다.
"""
import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request

YT_API = "https://www.googleapis.com/youtube/v3"
GEMINI_API = "https://generativelanguage.googleapis.com/v1beta"
# 앞에 있을수록 우선. 계정에서 쓸 수 있는 모델 중 첫 번째를 고른다.
# "gemini-flash-latest"는 구글이 항상 최신 Flash로 연결해 주는 이름이라 모델 교체에 강하다.
MODEL_PREFERENCE = ["gemini-flash-latest", "gemini-3.5-flash", "gemini-pro-latest"]


def http_json(url, data=None, headers=None, timeout=300):
    headers = dict(headers or {})
    body = None
    if data is not None:
        body = json.dumps(data).encode("utf-8")
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=body, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read().decode("utf-8")), None
    except urllib.error.HTTPError as e:
        try:
            err = json.loads(e.read().decode("utf-8"))
            msg = err.get("error", {}).get("message", str(err))
        except Exception:
            msg = str(e)
        return None, f"HTTP {e.code}: {msg}"
    except Exception as e:  # 네트워크 오류 등
        return None, str(e)


def video_id_from(s):
    s = s.strip()
    if re.fullmatch(r"[A-Za-z0-9_-]{11}", s):
        return s
    m = re.search(r"(?:v=|youtu\.be/|shorts/|embed/|live/)([A-Za-z0-9_-]{11})", s)
    return m.group(1) if m else None


def iso_duration_to_sec(d):
    m = re.fullmatch(r"P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", d or "")
    if not m:
        return None
    dd, h, mi, s = (int(x) if x else 0 for x in m.groups())
    return dd * 86400 + h * 3600 + mi * 60 + s


def yt_headers():
    k = os.environ.get("YOUTUBE_API_KEY")
    return {"X-Goog-Api-Key": k} if k else {}


def gemini_headers():
    k = os.environ.get("GEMINI_API_KEY")
    return {"x-goog-api-key": k} if k else {}


def fetch_metadata(vid):
    q = urllib.parse.urlencode({"part": "snippet,statistics,contentDetails", "id": vid})
    data, err = http_json(f"{YT_API}/videos?{q}", headers=yt_headers(), timeout=30)
    if err:
        return None, f"YouTube Data API 오류: {err}"
    if not data.get("items"):
        return None, "영상을 찾지 못했어요 (비공개이거나 삭제된 영상일 수 있어요)."
    it = data["items"][0]
    sn, st, cd = it["snippet"], it.get("statistics", {}), it.get("contentDetails", {})
    meta = {
        "id": vid,
        "url": f"https://www.youtube.com/watch?v={vid}",
        "title": sn.get("title"),
        "channel": sn.get("channelTitle"),
        "channel_id": sn.get("channelId"),
        "published": sn.get("publishedAt"),
        "description": sn.get("description", ""),
        "tags": sn.get("tags", []),
        "duration_sec": iso_duration_to_sec(cd.get("duration")),
        "views": int(st["viewCount"]) if "viewCount" in st else None,
        "likes": int(st["likeCount"]) if "likeCount" in st else None,
        "comments": int(st["commentCount"]) if "commentCount" in st else None,
    }
    q = urllib.parse.urlencode({"part": "statistics", "id": meta["channel_id"]})
    ch, err = http_json(f"{YT_API}/channels?{q}", headers=yt_headers(), timeout=30)
    if not err and ch.get("items"):
        cst = ch["items"][0].get("statistics", {})
        if not cst.get("hiddenSubscriberCount"):
            meta["subscribers"] = int(cst.get("subscriberCount", 0))
    return meta, None


def model_candidates():
    """시도할 모델 순서. 404(종료된 모델)가 나면 다음 후보로 넘어간다."""
    forced = os.environ.get("GEMINI_MODEL")
    if forced:
        return [forced], None
    data, err = http_json(f"{GEMINI_API}/models?pageSize=200", headers=gemini_headers(), timeout=30)
    if err:
        return None, err
    names = [m["name"].split("/", 1)[1] for m in data.get("models", [])
             if "generateContent" in m.get("supportedGenerationMethods", [])]
    out = [p for p in MODEL_PREFERENCE if p in names]

    def ver(n):
        m = re.match(r"gemini-(\d+(?:\.\d+)?)-flash$", n)
        return float(m.group(1)) if m else None
    out += sorted((n for n in names if ver(n) is not None and n not in out), key=ver, reverse=True)
    return (out, None) if out else (None, "사용 가능한 제미나이 모델이 없어요.")


PROMPTS = {
    "transcript": """이 유튜브 영상을 처음부터 끝까지 보고 한국어로 답해 주세요.
## 전체 대사
말소리를 [mm:ss] 타임스탬프와 함께 빠짐없이 받아 적으세요. 화면에만 나오는 자막·텍스트는 (화면 자막: ...)으로 표시하세요.
## 장면 목록
[mm:ss] 단위로 화면에 무엇이 보이는지 한 줄씩 적으세요.""",

    "summary": """이 유튜브 영상을 처음부터 끝까지 보고 한국어로 정리해 주세요.
## 한 줄 요약
## 핵심 내용
번호를 매겨 핵심 내용을 빠짐없이 정리하세요. 수치·도구 이름·단계는 그대로 살리세요.
## 장면별 타임라인
[mm:ss] 장면 설명 — 그때 나오는 말/화면 자막
## 바로 써먹을 수 있는 실천 항목
## 영상에 나온 그대로의 핵심 문장 (인용)""",

    "benchmark": """이 유튜브 쇼츠를 처음부터 끝까지 보고, 벤치마킹용으로 한국어로 분석해 주세요.
추측은 '추정'이라고 표시하고, 실제로 보이고 들리는 것을 근거로 쓰세요.

## 0. 영상 개요
유형 판정: 정보형 / 스토리형 / 반응형 / 하이브리드(어떤 조합인지) 중 무엇이고 왜 그런지.

## 1. 전체 대사와 화면 자막
[mm:ss] 단위로 받아 적기. 화면 고정 자막(상단 후킹 문구 등)은 따로 표시.

## 2. 구조 분해 (하이브리드 4단 구조 기준)
- 0~3초: 스크롤을 멈추게 하는 장치 (시각 / 청각 / 생각(궁금·고민·문제) / 공감)
- 4~10초: 궁금증을 만드는 문장
- 11~24초: 전개와 반전
- 25~30초(끝): 마무리 임팩트, 첫 컷과의 연결(무한 루프 장치) 유무

## 3. 6대 핵심 요소
1) 카피라이팅: 제목·상단 문구의 공식
2) 도입부 후킹 3초
3) 영상 길이·호흡: 컷 수(대략), 컷 전환 템포, 효과음·BGM 배치
4) 업로드 관련 단서(있으면)
5) 인게이지먼트 유도: 댓글·저장·공유를 부르는 장치
6) 무한 루프 재생 장치

## 4. 소스와 제작 방식
원본 소스의 종류(직접 촬영 / 스톡 / 타 영상 인용 추정 등), TTS·본인 목소리 여부, 자막 스타일, 편집 기법.
저작권·재사용 위험이 보이면 짚어 주세요.

## 5. 내 영상에 가져올 '구조' (그대로 베끼기 금지)
다른 주제에 이 구조를 옮겨 쓰는 템플릿을 3개 만들어 주세요.

## 6. 개선할 점""",
}


def gemini_watch(url, mode, extra):
    models, err = model_candidates()
    if err:
        return None, None, err
    prompt = PROMPTS[mode] + (f"\n\n추가 요청: {extra}" if extra else "")
    payload = {
        "contents": [{"parts": [
            {"file_data": {"file_uri": url}},
            {"text": prompt},
        ]}],
        "generationConfig": {"temperature": 0.2},
    }
    for model in models[:4]:
        data, err = http_json(f"{GEMINI_API}/models/{model}:generateContent", data=payload,
                              headers=gemini_headers(), timeout=600)
        if err and err.startswith("HTTP 404"):
            continue  # 종료된 모델이면 다음 후보로
        if err:
            return model, None, err
        try:
            parts = data["candidates"][0]["content"]["parts"]
            text = "".join(p.get("text", "") for p in parts if not p.get("thought")).strip()
        except (KeyError, IndexError):
            return model, None, "제미나이 응답이 비어 있어요: " + json.dumps(data, ensure_ascii=False)[:500]
        return model, (text, data.get("usageMetadata", {})), None
    return None, None, f"시도한 모델을 모두 쓸 수 없어요: {err}"


def fmt_int(n):
    return f"{n:,}" if isinstance(n, int) else "-"


def render_meta(m):
    lines = [f"# {m['title']}", "",
             f"- 링크: {m['url']}",
             f"- 채널: {m['channel']} (구독자 {fmt_int(m.get('subscribers'))})",
             f"- 게시일: {m['published']}",
             f"- 길이: {m['duration_sec']}초" if m.get("duration_sec") is not None else "- 길이: -",
             f"- 조회수 {fmt_int(m['views'])} · 좋아요 {fmt_int(m['likes'])} · 댓글 {fmt_int(m['comments'])}"]
    if m.get("views") and m.get("subscribers"):
        lines.append(f"- 구독자 대비 조회수: {m['views'] / m['subscribers']:.1f}배")
    if m.get("views") and m.get("likes") is not None:
        lines.append(f"- 좋아요율: {m['likes'] / m['views'] * 100:.2f}%")
    if m.get("description"):
        lines += ["", "## 영상 설명란", "", m["description"]]
    return "\n".join(lines)


def main():
    ap = argparse.ArgumentParser(description="유튜브 영상 보기 (YouTube Data API + Gemini)")
    ap.add_argument("url")
    ap.add_argument("--mode", choices=list(PROMPTS), default="summary")
    ap.add_argument("--ask", default="", help="제미나이에게 덧붙일 추가 요청")
    ap.add_argument("--meta-only", action="store_true", help="제미나이 없이 영상 정보만")
    ap.add_argument("--out", help="결과를 저장할 .md 경로")
    a = ap.parse_args()

    vid = video_id_from(a.url)
    if not vid:
        sys.exit("유튜브 링크에서 영상 ID를 찾지 못했어요.")
    url = f"https://www.youtube.com/watch?v={vid}"

    out = []
    meta, err = fetch_metadata(vid)
    if err:
        out.append(f"> ⚠️ {err}\n> (www.googleapis.com 네트워크 시크릿을 확인하세요)\n\n# {url}")
    else:
        out.append(render_meta(meta))

    if not a.meta_only:
        model, result, err = gemini_watch(url, a.mode, a.ask)
        if err:
            out.append(f"\n> ⚠️ 제미나이 영상 분석 실패: {err}\n"
                       "> generativelanguage.googleapis.com 네트워크 시크릿(헤더 x-goog-api-key)을 확인하세요.")
        else:
            text, usage = result
            out.append(f"\n---\n_제미나이 분석 ({model}, 모드: {a.mode}, "
                       f"토큰 {fmt_int(usage.get('totalTokenCount'))})_\n\n{text}")

    doc = "\n".join(out) + "\n"
    if a.out:
        os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
        with open(a.out, "w", encoding="utf-8") as f:
            f.write(doc)
        print(f"[저장됨] {a.out}\n")
    print(doc)


if __name__ == "__main__":
    main()
