"""Check published answer and lecture data. Does not assert external source accuracy."""
import argparse
import json
import re
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1] / "docs"
YEARS = (2020, 2022, 2023, 2024, 2025, 2026)
BOOKS = {"psychology", "clinical", "development", "counselling"}


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def is_text(value):
    return isinstance(value, str) and bool(value.strip())


def safe_link(value):
    parsed = urlsplit(value)
    return parsed.scheme == "https" and bool(parsed.hostname) and parsed.username is None and parsed.password is None


def squares(value):
    latin = r"[A-Za-zＡ-Ｚａ-ｚ]+"
    plain = len(re.sub(latin + r"|[\r\n]", "", value))
    return plain + sum((len(run) + 1) // 2 for run in re.findall(latin, value))


def check_answer(year, number):
    path = ROOT / "answers" / f"{year}-{number}.json"
    if not path.exists():
        return "missing"
    data = read_json(path)
    assert int(data["year"]) == year and int(data["question"]) == number, path
    status = data["status"]
    assert status in {"verified", "draft", "pending"}, path
    if status == "pending":
        return status
    assert is_text(data["answer"]), path
    raw = len(data["answer"].replace("\r", "").replace("\n", ""))
    assert data["character_count"] == raw, (path,data["character_count"],raw)
    assert all(map(is_text,data["rubric"])), path
    for source in data["sources"]:
        assert all(is_text(source[k]) for k in ("title","url","locator","supports")) and safe_link(source["url"]), path
    for public in data["public_answer_comparison"]:
        assert all(is_text(public[k]) for k in ("title","url","summary")) and safe_link(public["url"]), path
    review = data["verification"]
    assert isinstance(review["rounds"], int) and review["rounds"] >= 0 and all(map(is_text, review["notes"])), path
    if status == "verified":
        assert data["sources"] and data["rubric"] and review["notes"] and review["rounds"] >= 3, path
        assert squares(data["answer"]) <= 600, path
    return status


def check_lectures(complete):
    path = ROOT / "lectures" / "manifest.json"
    if not path.exists():
        assert not complete, "No lecture manifest"
        return {}
    manifest = read_json(path)
    ids = set()
    result = {}
    for book in manifest["books"]:
        id_ = book["id"]
        assert id_ in BOOKS and id_ not in ids and is_text(book["title"]) and isinstance(book["edition"],int), book
        ids.add(id_)
        numbers = set()
        total = ready = voiced = 0
        for item in book["episodes"]:
            total += 1
            number = item["episode"]
            assert isinstance(number,int) and 1 <= number <= 20 and number not in numbers, item
            numbers.add(number)
            assert is_text(item["title"]) and is_text(item["chapter"]), item
            filename = f"{number:02d}"
            episode_path = ROOT / "lectures" / id_ / (filename + ".json")
            if not episode_path.exists():
                continue
            data = read_json(episode_path)
            assert data["book_id"] == id_ and int(data["episode"]) == number, episode_path
            assert all(is_text(data[k]) for k in ("title","chapter","text","practice","model")), episode_path
            assert squares(data["model"]) <= 600 and data["rubric"] and all(map(is_text,data["rubric"])), episode_path
            for source in data["sources"]:
                assert is_text(source["title"]) and safe_link(source["url"]), episode_path
            if "key_points" in data:
                assert all(map(is_text,data["key_points"])), episode_path
            if "glossary" in data:
                assert all(is_text(entry["term"]) and is_text(entry["meaning"]) for entry in data["glossary"]), episode_path
            ready += 1
            audio = data.get("audio")
            if audio is None:
                continue
            assert audio == filename + ".mp3" and is_text(data["credit"]), episode_path
            sound = episode_path.with_suffix(".mp3")
            assert sound.stat().st_size > 1000, sound
            voiced += 1
        result[id_] = {"planned":total,"texts":ready,"audio":voiced}
        if complete:
            assert 15 <= total <= 20 and total == ready == voiced, result
    if complete:
        assert ids == BOOKS
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--complete-answers", action="store_true")
    parser.add_argument("--complete-lectures", action="store_true")
    args = parser.parse_args()
    statuses = {}
    for year in YEARS:
        for number in range(1,6):
            status = check_answer(year, number)
            statuses[status] = statuses.get(status,0)+1
    if args.complete_answers:
        assert statuses == {"verified":len(YEARS)*5}, statuses
    print("Answers:", statuses)
    print("Lectures:", check_lectures(args.complete_lectures))


if __name__ == "__main__":
    main()
