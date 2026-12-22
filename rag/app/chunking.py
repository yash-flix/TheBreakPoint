"""Turn the knowledge-base PDF into one chunk per section or FAQ pair.

The PDF has a consistent layout, so font size identifies each line's role. That
keeps every question with its answer, which fixed-size splitting would not.
"""

import re
from dataclasses import dataclass
from pathlib import Path

import pdfplumber

TITLE_SIZE = 20  # page titles are 30-36pt
CHROME_SIZE = 9.5  # running header, footer and eyebrow label are 8-9pt
WHOLE_PAGE = None

# Sections that must not be searchable, as (page, heading).
EXCLUDED: dict[tuple[int, str | None], str] = {
    (1, "What this document is"): "about the PDF",
    (1, "How to read it"): "about the PDF",
    (1, "Find the right section"): "about the PDF",
    (1, "Version note"): "about the PDF",
    (12, "Options for the first conversation"): "bot instruction, in the system prompt",
    (13, "Enquiries from Sza"): "bot instruction, in the system prompt",
    # These describe the old rules-based Sza and are untrue of this one.
    (14, "FAQ messages in the reviewed Sza build"): "replaced in supplement.md",
    (14, "Separate enquiries in the reviewed build"): "describes the old build",
    (19, "Are my questions to Sza sent or saved?"): "replaced in supplement.md",
    (20, "Is Sza a live person or a generative AI chatbot?"): "replaced in supplement.md",
    (21, WHOLE_PAGE): "bot instructions, in the system prompt",
    (22, WHOLE_PAGE): "release checklist",
}


@dataclass(frozen=True)
class Chunk:
    page: int | None
    title: str
    heading: str
    body: str

    @property
    def text(self) -> str:
        return f"{self.title}: {self.heading}\n{self.body}"


def parse_pdf(path: Path) -> list[Chunk]:
    chunks: list[Chunk] = []
    with pdfplumber.open(path) as pdf:
        for number, page in enumerate(pdf.pages, 1):
            title: list[str] = []
            sections: list[tuple[list[str], list[str]]] = []
            for line in page.extract_text_lines(return_chars=True):
                first = line["chars"][0]
                size, bold = first["size"], "Bold" in first["fontname"]
                text = line["text"].strip()
                if size < CHROME_SIZE:
                    continue
                if size > TITLE_SIZE:
                    title.append(text)
                elif bold:
                    # A bold line straight after another is a wrapped heading.
                    if sections and not sections[-1][1]:
                        sections[-1][0].append(text)
                    else:
                        sections.append(([text], []))
                elif sections:
                    sections[-1][1].append(text)
            for heading, body in sections:
                chunks.append(Chunk(number, " ".join(title), " ".join(heading), " ".join(body)))
    return chunks


def apply_exclusions(chunks: list[Chunk]) -> list[Chunk]:
    present = {(c.page, c.heading) for c in chunks} | {(c.page, WHOLE_PAGE) for c in chunks}
    missing = EXCLUDED.keys() - present
    if missing:
        # The PDF changed. Stop, or outdated statements could become searchable.
        raise ValueError(f"Excluded sections not found, review chunking.EXCLUDED: {missing}")
    return [
        c
        for c in chunks
        if (c.page, c.heading) not in EXCLUDED and (c.page, WHOLE_PAGE) not in EXCLUDED
    ]


def parse_supplement(path: Path) -> list[Chunk]:
    sections = re.split(r"^## ", path.read_text(), flags=re.M)[1:]
    parts = (section.partition("\n") for section in sections)
    return [Chunk(None, "About Sza", h.strip(), " ".join(b.split())) for h, _, b in parts]


PDF_NAME = "knowledge-base.pdf"  # private, so git-ignored


def load_chunks(data_dir: Path) -> list[Chunk]:
    chunks = apply_exclusions(parse_pdf(data_dir / PDF_NAME))
    return chunks + parse_supplement(data_dir / "supplement.md")
