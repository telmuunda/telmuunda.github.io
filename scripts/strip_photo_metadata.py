#!/usr/bin/env python3
"""Losslessly remove EXIF/XMP/IPTC (including GPS) from JPEGs.

Keeps the orientation, the colour profile and the owner fields (EXIF Artist and
Copyright). Drops everything else, including any appended motion-photo video.

Usage: python3 scripts/strip_photo_metadata.py photo.jpg [more.jpg ...]
"""
import struct
import sys

ORIENTATION, ARTIST, COPYRIGHT = 0x0112, 0x013B, 0x8298
TYPE_SIZES = {1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8}


def kept_tags(segment):
    """Return {tag: value} for orientation, artist and copyright in an EXIF segment."""
    if not segment.startswith(b"Exif\0\0"):
        return {}
    tiff = segment[6:]
    end = "<" if tiff[:2] == b"II" else ">"
    offset = struct.unpack(end + "I", tiff[4:8])[0]
    found = {}
    for i in range(struct.unpack(end + "H", tiff[offset:offset + 2])[0]):
        entry = tiff[offset + 2 + 12 * i:offset + 14 + 12 * i]
        tag, kind, count = struct.unpack(end + "HHI", entry[:8])
        if tag == ORIENTATION:
            found[tag] = struct.unpack(end + "H", entry[8:10])[0]
        elif tag in (ARTIST, COPYRIGHT) and kind == 2:
            size = count * TYPE_SIZES[kind]
            raw = entry[8:8 + size] if size <= 4 else tiff[struct.unpack(end + "I", entry[8:12])[0]:][:size]
            text = raw.rstrip(b"\0")
            if text.strip():
                found[tag] = text
    return found


def exif_segment(tags):
    """Build a minimal little-endian EXIF segment holding only the given tags."""
    tags = {k: v for k, v in tags.items() if not (k == ORIENTATION and v == 1)}
    if not tags:
        return b""
    entries, extra = [], b""
    data_start = 8 + 2 + 12 * len(tags) + 4
    for tag in sorted(tags):
        value = tags[tag]
        if tag == ORIENTATION:
            entries.append(struct.pack("<HHIHH", tag, 3, 1, value, 0))
            continue
        raw = value + b"\0"
        if len(raw) <= 4:
            entries.append(struct.pack("<HHI", tag, 2, len(raw)) + raw.ljust(4, b"\0"))
        else:
            entries.append(struct.pack("<HHII", tag, 2, len(raw), data_start + len(extra)))
            extra += raw + (b"\0" if len(raw) % 2 else b"")
    tiff = b"II*\0" + struct.pack("<IH", 8, len(entries)) + b"".join(entries) + b"\0\0\0\0" + extra
    body = b"Exif\0\0" + tiff
    return b"\xff\xe1" + struct.pack(">H", len(body) + 2) + body


def strip(data):
    assert data[:2] == b"\xff\xd8", "not a JPEG"
    kept, tags, i = [], {}, 2
    while i < len(data):
        assert data[i] == 0xFF, "unexpected byte in JPEG"
        marker = data[i + 1]
        if marker == 0xFF:
            i += 1
            continue
        if marker == 0xD9:  # end of image; anything after it (motion-photo video) is dropped
            kept.append(b"\xff\xd9")
            break
        size = struct.unpack(">H", data[i + 2:i + 4])[0]
        segment = data[i + 4:i + 2 + size]
        end = i + 2 + size
        if marker == 0xDA:  # copy the compressed scan that follows
            while not (data[end] == 0xFF and data[end + 1] != 0 and not 0xD0 <= data[end + 1] <= 0xD7):
                end += 1
        if marker == 0xE1:
            for tag, value in kept_tags(segment).items():
                tags.setdefault(tag, value)
        private = marker in (0xE1, 0xED, 0xFE) or (marker == 0xE2 and not segment.startswith(b"ICC_PROFILE"))
        if not private:
            kept.append(data[i:end])
        i = end
    return b"\xff\xd8" + exif_segment(tags) + b"".join(kept)


if __name__ == "__main__":
    for path in sys.argv[1:]:
        with open(path, "rb") as source:
            clean = strip(source.read())
        with open(path, "wb") as target:
            target.write(clean)
        print("cleaned", path)
