"""Pack the four drawings into the engine's data file.

build_data.py out.json brief-art.json proposal-art.json build-art.json launch-art.json
Every drawing gets exactly S strands of exactly P points, in pen order, so any drawing can turn
into any other: strand i always has a partner. Strokes are smoothed (Catmull-Rom), then the
longest pieces are split until there are S, then each strand is resampled to P points evenly
spaced along its length. Coordinates are integers in the 1000 x 560 art box.
"""
import json, math, sys

S, P = 48, 24


def length(s):
    return sum(math.dist(s[i], s[i + 1]) for i in range(len(s) - 1))


def catmull(pts, step=2.0):
    out = []
    n = len(pts)
    for i in range(n - 1):
        p0, p1, p2, p3 = pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, n - 1)]
        k = max(2, math.ceil(math.dist(p1, p2) / step))
        for j in range(k):
            t = j / k
            t2, t3 = t * t, t * t * t
            out.append(tuple(
                0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3)
                for d in (0, 1)))
    out.append(tuple(pts[-1]))
    return out


def cut(pl, at):
    """Split a dense polyline at arc length `at`."""
    acc = 0.0
    for i in range(len(pl) - 1):
        d = math.dist(pl[i], pl[i + 1])
        if acc + d >= at:
            f = (at - acc) / d if d else 0
            m = (pl[i][0] + (pl[i + 1][0] - pl[i][0]) * f, pl[i][1] + (pl[i + 1][1] - pl[i][1]) * f)
            return pl[: i + 1] + [m], [m] + pl[i + 1:]
        acc += d
    return pl, [pl[-1], pl[-1]]


def resample(pl, n):
    L = length(pl)
    if L == 0:
        return [pl[0]] * n
    out, acc, i = [], 0.0, 0
    targets = [L * k / (n - 1) for k in range(n)]
    seg = [math.dist(pl[j], pl[j + 1]) for j in range(len(pl) - 1)]
    for t in targets:
        while i < len(seg) - 1 and acc + seg[i] < t:
            acc += seg[i]
            i += 1
        f = (t - acc) / seg[i] if seg[i] else 0
        f = min(max(f, 0), 1)
        out.append((pl[i][0] + (pl[i + 1][0] - pl[i][0]) * f, pl[i][1] + (pl[i + 1][1] - pl[i][1]) * f))
    return out


def pack(art):
    # (strand polyline, stroke index); strands of one stroke stay consecutive, in pen order
    strands = [(catmull(s), g) for g, s in enumerate(art["strokes"])]
    if len(strands) > S:
        raise SystemExit(f"{art['name']}: {len(strands)} strokes, more than S={S}")
    while len(strands) < S:
        k = max(range(len(strands)), key=lambda i: length(strands[i][0]))
        a, b = cut(strands[k][0], length(strands[k][0]) / 2)
        strands[k:k + 1] = [(a, strands[k][1]), (b, strands[k][1])]
    pts = []
    for pl, _ in strands:
        for x, y in resample(pl, P):
            pts += [round(x), round(y)]
    return {"name": art["name"], "groups": [g for _, g in strands], "pts": pts}


def main():
    out = sys.argv[1]
    arts = [json.load(open(f)) for f in sys.argv[2:]]
    data = {"box": [1000, 560], "S": S, "P": P, "drawings": [pack(a) for a in arts]}
    json.dump(data, open(out, "w"), separators=(",", ":"))
    import gzip
    raw = open(out, "rb").read()
    print(out, len(raw), "bytes,", len(gzip.compress(raw)), "gzipped")


if __name__ == "__main__":
    main()
