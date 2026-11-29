"""Zero-dependency QR Code SVG generator (ISO/IEC 18004, Byte mode, ECC Level L).

Generates crisp, locally rendered SVG QR codes for Wi-Fi pairing URLs without
ever sending the secret access key to any external service.
Supports QR versions 1 through 10 (up to 271 UTF-8 bytes).
"""

from __future__ import annotations

from typing import List, Tuple

# (version, total_codewords, ec_codewords_per_block, num_blocks, alignment_centers)
_VERSION_TABLE: List[Tuple[int, int, int, int, List[int]]] = [
    (1, 26, 7, 1, []),
    (2, 44, 10, 1, [6, 18]),
    (3, 70, 15, 1, [6, 22]),
    (4, 100, 20, 1, [6, 26]),
    (5, 134, 26, 1, [6, 30]),
    (6, 172, 18, 2, [6, 34]),
    (7, 196, 20, 2, [6, 22, 38]),
    (8, 242, 24, 2, [6, 24, 42]),
    (9, 292, 30, 2, [6, 26, 46]),
    (10, 346, 18, 4, [6, 28, 50]),
]

# GF(256) tables with primitive polynomial 0x11d
_GF_EXP = [0] * 512
_GF_LOG = [0] * 256
_x = 1
for _i in range(255):
    _GF_EXP[_i] = _x
    _GF_LOG[_x] = _i
    _x <<= 1
    if _x & 0x100:
        _x ^= 0x11D
for _i in range(255, 512):
    _GF_EXP[_i] = _GF_EXP[_i - 255]


def _gf_mul(a: int, b: int) -> int:
    if a == 0 or b == 0:
        return 0
    return _GF_EXP[_GF_LOG[a] + _GF_LOG[b]]


def _rs_generator(degree: int) -> List[int]:
    poly = [1]
    for i in range(degree):
        next_poly = [0] * (len(poly) + 1)
        root = _GF_EXP[i]
        for j, coeff in enumerate(poly):
            next_poly[j] ^= coeff
            next_poly[j + 1] ^= _gf_mul(coeff, root)
        poly = next_poly
    return poly


def _rs_remainder(data: List[int], ec_len: int) -> List[int]:
    gen = _rs_generator(ec_len)
    rem = list(data) + [0] * ec_len
    for i in range(len(data)):
        factor = rem[i]
        if factor != 0:
            for j in range(1, len(gen)):
                rem[i + j] ^= _gf_mul(gen[j], factor)
    return rem[len(data):]


def _select_version(byte_len: int) -> Tuple[int, int, int, int, List[int]]:
    for entry in _VERSION_TABLE:
        ver, total_cw, ec_per_blk, n_blks, _ = entry
        data_cw = total_cw - ec_per_blk * n_blks
        # 4-bit mode + (8 or 16)-bit count + 8*byte_len + 4-bit terminator
        count_bits = 8 if ver <= 9 else 16
        capacity_bytes = (data_cw * 8 - 4 - count_bits) // 8
        if byte_len <= capacity_bytes:
            return entry
    raise ValueError("Text zu lang für QR-Code")


def _encode_data_codewords(payload: bytes, ver: int, data_cw: int) -> List[int]:
    bits: List[int] = []

    def push_bits(val: int, length: int) -> None:
        for shift in range(length - 1, -1, -1):
            bits.append((val >> shift) & 1)

    # Byte mode indicator = 0100
    push_bits(0b0100, 4)
    push_bits(len(payload), 8 if ver <= 9 else 16)
    for b in payload:
        push_bits(b, 8)

    max_bits = data_cw * 8
    # Terminator (up to 4 zeros)
    term = min(4, max_bits - len(bits))
    bits.extend([0] * term)
    # Pad to byte boundary
    while len(bits) % 8 != 0:
        bits.append(0)

    out: List[int] = []
    for i in range(0, len(bits), 8):
        byte_val = 0
        for j in range(8):
            byte_val = (byte_val << 1) | bits[i + j]
        out.append(byte_val)

    pad_bytes = (0xEC, 0x11)
    idx = 0
    while len(out) < data_cw:
        out.append(pad_bytes[idx % 2])
        idx += 1
    return out


def _interleave_blocks(data_cw: List[int], ec_per_blk: int, n_blks: int) -> List[int]:
    base_len = len(data_cw) // n_blks
    extra = len(data_cw) % n_blks
    data_blocks: List[List[int]] = []
    ec_blocks: List[List[int]] = []
    pos = 0
    for b in range(n_blks):
        blk_len = base_len + (1 if b >= n_blks - extra else 0)
        blk = data_cw[pos : pos + blk_len]
        pos += blk_len
        data_blocks.append(blk)
        ec_blocks.append(_rs_remainder(blk, ec_per_blk))

    result: List[int] = []
    max_data = max(len(b) for b in data_blocks)
    for i in range(max_data):
        for blk in data_blocks:
            if i < len(blk):
                result.append(blk[i])
    for i in range(ec_per_blk):
        for ec in ec_blocks:
            result.append(ec[i])
    return result


def _format_bits(mask: int) -> int:
    # ECC Level L = 01
    data = (0b01 << 3) | (mask & 0b111)
    rem = data << 10
    for i in range(14, 9, -1):
        if (rem >> i) & 1:
            rem ^= 0x537 << (i - 10)
    return ((data << 10) | rem) ^ 0x5412


def _version_bits(ver: int) -> int:
    rem = ver << 12
    for i in range(17, 11, -1):
        if (rem >> i) & 1:
            rem ^= 0x1F25 << (i - 12)
    return (ver << 12) | rem


def generate_qr_matrix(text: str) -> List[List[bool]]:
    """Build a 2D boolean QR code matrix (True = dark module)."""
    payload = text.encode("utf-8")
    ver, total_cw, ec_per_blk, n_blks, align_centers = _select_version(len(payload))
    data_cw_count = total_cw - ec_per_blk * n_blks
    data_cw = _encode_data_codewords(payload, ver, data_cw_count)
    codewords = _interleave_blocks(data_cw, ec_per_blk, n_blks)

    size = 17 + 4 * ver
    modules: List[List[bool]] = [[False] * size for _ in range(size)]
    is_func: List[List[bool]] = [[False] * size for _ in range(size)]

    def set_func(r: int, c: int, val: bool) -> None:
        if 0 <= r < size and 0 <= c < size:
            modules[r][c] = val
            is_func[r][c] = True

    # Finder patterns + separators
    for fr, fc in ((0, 0), (0, size - 7), (size - 7, 0)):
        for dr in range(-1, 8):
            for dc in range(-1, 8):
                r, c = fr + dr, fc + dc
                if 0 <= r < size and 0 <= c < size:
                    in_outer = 0 <= dr <= 6 and 0 <= dc <= 6
                    on_border = dr in (0, 6) or dc in (0, 6)
                    in_center = 2 <= dr <= 4 and 2 <= dc <= 4
                    set_func(r, c, in_outer and (on_border or in_center))

    # Timing patterns
    for i in range(8, size - 8):
        set_func(6, i, i % 2 == 0)
        set_func(i, 6, i % 2 == 0)

    # Alignment patterns
    for ar in align_centers:
        for ac in align_centers:
            if is_func[ar][ac]:
                continue
            for dr in range(-2, 3):
                for dc in range(-2, 3):
                    dist = max(abs(dr), abs(dc))
                    set_func(ar + dr, ac + dc, dist != 1)

    # Reserve format info areas & dark module
    for i in range(9):
        if i != 6:
            set_func(8, i, False)
            set_func(i, 8, False)
    for i in range(8):
        set_func(8, size - 1 - i, False)
        set_func(size - 1 - i, 8, False)
    set_func(size - 8, 8, True)

    # Version info (versions >= 7)
    if ver >= 7:
        vbits = _version_bits(ver)
        for i in range(18):
            bit = bool((vbits >> i) & 1)
            a, b = size - 11 + (i % 3), i // 3
            set_func(a, b, bit)
            set_func(b, a, bit)

    # Place data bits in zigzag
    bit_stream: List[bool] = []
    for cw in codewords:
        for shift in range(7, -1, -1):
            bit_stream.append(bool((cw >> shift) & 1))

    bit_idx = 0
    upward = True
    col = size - 1
    while col > 0:
        if col == 6:
            col -= 1
        rows = range(size - 1, -1, -1) if upward else range(size)
        for r in rows:
            for dc in (0, -1):
                c = col + dc
                if not is_func[r][c]:
                    val = bit_stream[bit_idx] if bit_idx < len(bit_stream) else False
                    bit_idx += 1
                    # Apply Mask 0: (r + c) % 2 == 0
                    modules[r][c] = val ^ ((r + c) % 2 == 0)
        upward = not upward
        col -= 2

    # Write format info for Mask 0 (ISO/IEC 18004 Figure 25: MSB=bit14 .. LSB=bit0)
    fbits = _format_bits(0)
    # Top-left horizontal: (8,0..5), (8,7), (8,8) = bits 14..7
    # Top-left vertical:   (7,8), (5..0,8)        = bits 6..0
    tl_coords = [
        (8, 0), (8, 1), (8, 2), (8, 3), (8, 4), (8, 5), (8, 7), (8, 8),
        (7, 8), (5, 8), (4, 8), (3, 8), (2, 8), (1, 8), (0, 8),
    ]
    # Bottom-left vertical: (size-1..size-7, 8)   = bits 14..8
    # Top-right horizontal: (8, size-8..size-1)   = bits 7..0
    br_coords = [
        (size - 1, 8), (size - 2, 8), (size - 3, 8), (size - 4, 8),
        (size - 5, 8), (size - 6, 8), (size - 7, 8),
        (8, size - 8), (8, size - 7), (8, size - 6), (8, size - 5),
        (8, size - 4), (8, size - 3), (8, size - 2), (8, size - 1),
    ]
    for idx in range(15):
        bit = bool((fbits >> (14 - idx)) & 1)
        r1, c1 = tl_coords[idx]
        r2, c2 = br_coords[idx]
        modules[r1][c1] = bit
        modules[r2][c2] = bit
    modules[size - 8][8] = True

    return modules


def render_qr_svg(text: str, quiet_zone: int = 4) -> str:
    """Render ``text`` as a crisp, self-contained SVG QR code string."""
    matrix = generate_qr_matrix(text)
    size = len(matrix)
    full = size + quiet_zone * 2
    rects: List[str] = []
    for r, row in enumerate(matrix):
        for c, dark in enumerate(row):
            if dark:
                rects.append(f'<rect x="{c + quiet_zone}" y="{r + quiet_zone}" width="1" height="1"/>')
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {full} {full}" '
        f'width="220" height="220" shape-rendering="crispEdges" role="img" aria-label="QR-Code">'
        f'<rect width="{full}" height="{full}" fill="#ffffff"/>'
        f'<g fill="#111827">{"".join(rects)}</g></svg>'
    )
