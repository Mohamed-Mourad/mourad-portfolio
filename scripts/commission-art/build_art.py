"""Turn traced strokes into the engine's data: strokes in pen order, fitted to the art box.

build_art.py name traced.json order.json out.json
Coordinates: a 1000 x 560 box, drawing fitted (contain), bottom-aligned, left-aligned.
"""
import json, math, sys

BOX_W, BOX_H = 1000, 560


def length(s):
    return sum(math.dist(s[i], s[i + 1]) for i in range(len(s) - 1))


def main():
    name, traced, orderf, out = sys.argv[1:5]
    t = json.load(open(traced))
    spec = json.load(open(orderf))[name]
    S = t["strokes"]
    if "clip_y" in spec:  # cut long lines that run out of the picture (the build's cable)
        cy = spec["clip_y"]
        def cut(s):
            out = []
            for a, b in zip(s, s[1:]):
                if a[1] >= cy and b[1] >= cy:
                    out.append(a)
                elif (a[1] - cy) * (b[1] - cy) < 0:
                    f = (cy - a[1]) / (b[1] - a[1])
                    m = [a[0] + (b[0] - a[0]) * f, cy]
                    if a[1] >= cy:
                        out += [a, m]
                    else:
                        out.append(m)
            if s and s[-1][1] >= cy:
                out.append(s[-1])
            return out
        S = [cut(s) for s in S]
        S = [s for s in S if len(s) >= 2]
    drop = spec.get("drop_under", 10)
    keep = [i for i in range(len(S)) if length(S[i]) >= drop]
    def parse(tok):
        return int(tok.rstrip(">")), tok.endswith(">")
    head = [parse(t) for t in spec.get("order", []) if t != "*"]
    late = [parse(t) for t in spec.get("late", [])]
    named = {i for i, _ in head + late}
    rest = [i for i in keep if i not in named]
    picked, prev_end = [], None

    def place(i, lr):
        nonlocal prev_end
        s = S[i]
        if lr:
            if s[0][0] > s[-1][0]:
                s = s[::-1]
        elif prev_end is None:
            if s[0][1] > s[-1][1]:  # the first stroke starts at its top end
                s = s[::-1]
        elif math.dist(prev_end, s[-1]) < math.dist(prev_end, s[0]):
            s = s[::-1]
        picked.append(s)
        prev_end = s[-1]

    if not head and spec.get("start") == "top":
        first = min(rest, key=lambda i: min(p[1] for p in S[i]))
        head = [(first, False)]
        rest.remove(first)
    for i, lr in head:
        if i in keep:
            place(i, lr)
    # the rest: always the nearest stroke end next, longer strokes a little preferred
    while rest:
        best = None
        for i in rest:
            for end in (0, -1):
                d = math.dist(prev_end, S[i][end]) - 0.1 * length(S[i]) if prev_end else -length(S[i])
                if best is None or d < best[0]:
                    best = (d, i)
        place(best[1], False)
        rest.remove(best[1])
    for i, lr in late:
        if i in keep:
            place(i, lr)
    xs = [p[0] for s in picked for p in s]
    ys = [p[1] for s in picked for p in s]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    k = min(BOX_W / (x1 - x0), BOX_H / (y1 - y0))
    ox, oy = 0, BOX_H - (y1 - y0) * k
    strokes = [[[round((x - x0) * k + ox, 1), round((y - y0) * k + oy, 1)] for x, y in s] for s in picked]
    json.dump({"name": name, "box": [BOX_W, BOX_H], "strokes": strokes}, open(out, "w"))
    print(name, len(strokes), "strokes, length", round(sum(length(s) for s in strokes)))


if __name__ == "__main__":
    main()
