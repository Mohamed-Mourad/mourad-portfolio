"""Trace a monoline drawing (black ink on white) into pen strokes.

trace.py in.jpg out.json [--preview out.png]
Strokes come out as polylines in image pixels, ordered for drawing (see order()).
"""
import json, math, sys
import numpy as np
from PIL import Image, ImageFilter
from skimage.morphology import skeletonize

UP = 2  # trace at 2x for smoother centre lines


def load(path):
    im = Image.open(path).convert("L")
    w, h = im.size
    im = im.resize((w * UP, h * UP), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.0))
    a = np.asarray(im)
    ink = a < 170
    return ink, (w, h)


N8 = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]


def graph(sk):
    ys, xs = np.nonzero(sk)
    pts = set(zip(ys.tolist(), xs.tolist()))
    def nb(p):
        y, x = p
        return [(y + dy, x + dx) for dy, dx in N8 if (y + dy, x + dx) in pts]
    deg = {p: len(nb(p)) for p in pts}
    return pts, nb, deg


def trace_edges(pts, nb, deg):
    node = {p for p in pts if deg[p] != 2}
    seen_edge = set()  # (a,b) pixel steps used
    edges = []
    def walk(start, nxt):
        path = [start, nxt]
        prev, cur = start, nxt
        seen_edge.add((start, nxt)); seen_edge.add((nxt, start))
        while cur not in node:
            cand = [q for q in nb(cur) if q != prev and (cur, q) not in seen_edge]
            if not cand:
                break
            # prefer 4-neighbours to avoid corner-cutting duplicates
            cand.sort(key=lambda q: abs(q[0] - cur[0]) + abs(q[1] - cur[1]))
            q = cand[0]
            seen_edge.add((cur, q)); seen_edge.add((q, cur))
            path.append(q)
            prev, cur = cur, q
            if cur == start:
                break
        return path
    for p in node:
        for q in nb(p):
            if (p, q) not in seen_edge:
                edges.append(walk(p, q))
    # pure loops (no nodes)
    rest = {p for p in pts if p not in node}
    used = {p for e in edges for p in e}
    for p in rest:
        if p in used:
            continue
        q = nb(p)[0]
        e = walk(p, q)
        used.update(e)
        edges.append(e)
    return edges, node


def length(pl):
    return sum(math.dist(pl[i], pl[i + 1]) for i in range(len(pl) - 1))


def rdp(pl, eps):
    if len(pl) < 3:
        return pl
    a, b = np.array(pl[0], float), np.array(pl[-1], float)
    ab = b - a
    n = np.linalg.norm(ab)
    best, idx = 0.0, 0
    for i in range(1, len(pl) - 1):
        p = np.array(pl[i], float)
        d = abs(ab[0] * (a[1] - p[1]) - ab[1] * (a[0] - p[0])) / n if n else np.linalg.norm(p - a)
        if d > best:
            best, idx = d, i
    if best > eps:
        return rdp(pl[: idx + 1], eps)[:-1] + rdp(pl[idx:], eps)
    return [pl[0], pl[-1]]


def direction(pl, at_start, k=8):
    """Unit direction leaving the polyline from one end, measured over k pixels."""
    seg = pl[:k] if at_start else pl[::-1][:k]
    d = np.array(seg[-1], float) - np.array(seg[0], float)
    n = np.linalg.norm(d)
    return d / n if n else d


def merge_through_junctions(edges, node, max_angle=35):
    """Join edge pairs that meet at a node and carry on in nearly the same direction."""
    changed = True
    edges = [list(e) for e in edges]
    while changed:
        changed = False
        ends = {}
        for i, e in enumerate(edges):
            if e[0] == e[-1] and len(e) > 2:
                continue
            ends.setdefault(e[0], []).append((i, True))
            ends.setdefault(e[-1], []).append((i, False))
        # cluster node pixels that touch, so a fat junction is one meeting point
        best = None
        for p, lst in ends.items():
            near = [(i, s) for q, l2 in ends.items() if max(abs(q[0] - p[0]), abs(q[1] - p[1])) <= 3 for i, s in l2]
            near = list(dict.fromkeys(near))
            if len(near) == 2 and near[0][0] != near[1][0]:
                # only two ends meet here (a spur was pruned): they are one line
                (i, si), (j, sj) = near
                best = (-1.0, i, si, j, sj)
                break
            for a in range(len(near)):
                for b in range(a + 1, len(near)):
                    (i, si), (j, sj) = near[a], near[b]
                    if i == j:
                        continue
                    di = -direction(edges[i], si)  # heading into the junction
                    dj = direction(edges[j], sj)   # heading out of it
                    ang = math.degrees(math.acos(max(-1, min(1, float(di @ dj)))))
                    if ang < max_angle and (best is None or ang < best[0]):
                        best = (ang, i, si, j, sj)
        if best:
            _, i, si, j, sj = best
            ei = edges[i] if not si else edges[i][::-1]   # ends at junction
            ej = edges[j] if sj else edges[j][::-1]       # starts at junction
            joined = ei + ej[1:]
            edges = [e for k, e in enumerate(edges) if k not in (i, j)] + [joined]
            changed = True
    return edges


def prune(edges, node, deg, min_spur=10):
    out = []
    for e in edges:
        free = sum(1 for p in (e[0], e[-1]) if deg.get(p, 2) == 1)
        if free >= 1 and length(e) < min_spur:
            continue
        if length(e) < 4:
            continue
        out.append(e)
    return out


def order(strokes):
    """Pen order: start with the longest stroke (the outline), then always go to the nearest
    unused stroke end, flipping strokes so the pen starts at the near end."""
    left = list(range(len(strokes)))
    first = max(left, key=lambda i: length(strokes[i]))
    out = [strokes[first]]
    left.remove(first)
    while left:
        cur = out[-1][-1]
        best = None
        for i in left:
            s = strokes[i]
            for flip in (False, True):
                st = s[-1] if flip else s[0]
                d = math.dist(cur, st) - 0.15 * length(s)  # prefer longer strokes a little: structure before detail
                if best is None or d < best[0]:
                    best = (d, i, flip)
        _, i, flip = best
        out.append(strokes[i][::-1] if flip else strokes[i])
        left.remove(i)
    return out


def main():
    src, dst = sys.argv[1], sys.argv[2]
    ink, (w, h) = load(src)
    sk = skeletonize(ink)
    pts, nb, deg = graph(sk)
    edges, node = trace_edges(pts, nb, deg)
    edges = prune(edges, node, deg)
    edges = merge_through_junctions(edges, node)
    strokes = []
    for e in edges:
        pl = [(x / UP, y / UP) for y, x in e]
        pl = rdp(pl, 0.45)
        if length(pl) >= 3:
            strokes.append(pl)
    strokes = order(strokes)
    json.dump({"w": w, "h": h, "strokes": [[[round(x, 2), round(y, 2)] for x, y in s] for s in strokes]}, open(dst, "w"))
    print(f"{len(strokes)} strokes, total length {sum(length(s) for s in strokes):.0f}px")
    if len(sys.argv) > 4 and sys.argv[3] == "--preview":
        from PIL import ImageDraw
        im = Image.new("RGB", (w * 2, h * 2), "white")
        d = ImageDraw.Draw(im)
        import colorsys
        for k, s in enumerate(strokes):
            r, g, b = colorsys.hsv_to_rgb((k * 0.13) % 1, 0.8, 0.75)
            col = (int(r * 255), int(g * 255), int(b * 255))
            d.line([(x * 2, y * 2) for x, y in s], fill=col, width=3)
            d.text((s[0][0] * 2 + 4, s[0][1] * 2 - 10), str(k), fill=col)
        im.save(sys.argv[4])


if __name__ == "__main__":
    main()
