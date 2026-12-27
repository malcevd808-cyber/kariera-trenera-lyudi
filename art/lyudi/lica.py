"""28 придуманных лиц. Ключ: прежнее имя головы в игре. Настоящих людей тут нет: только доли и числа черт."""
from mh import *

# сокращения черт: имя → (что при плюсе, что при минусе). {s} = обе стороны
C = {
    'jw': ('chin/chin-width-incr', 'chin/chin-width-decr'), 'jb': ('chin/chin-bones-incr', 'chin/chin-bones-decr'),
    'ch': ('chin/chin-prominent-incr', 'chin/chin-prominent-decr'), 'chh': ('chin/chin-height-incr', 'chin/chin-height-decr'),
    'jd': ('chin/chin-jaw-drop-incr', 'chin/chin-jaw-drop-decr'), 'cl': ('chin/chin-cleft-incr', 'chin/chin-cleft-decr'),
    'pr': ('chin/chin-prognathism-incr', 'chin/chin-prognathism-decr'),
    'ck': ('cheek/{s}-cheek-bones-incr', 'cheek/{s}-cheek-bones-decr'), 'cv': ('cheek/{s}-cheek-volume-incr', 'cheek/{s}-cheek-volume-decr'),
    'ci': ('cheek/{s}-cheek-inner-incr', 'cheek/{s}-cheek-inner-decr'),
    'nl': ('nose/nose-scale-vert-incr', 'nose/nose-scale-vert-decr'), 'nd': ('nose/nose-scale-depth-incr', 'nose/nose-scale-depth-decr'),
    'nw': ('nose/nose-scale-horiz-incr', 'nose/nose-scale-horiz-decr'), 'nh': ('nose/nose-hump-incr', 'nose/nose-hump-decr'),
    'nc': ('nose/nose-curve-convex', 'nose/nose-curve-concave'), 'np': ('nose/nose-point-up', 'nose/nose-point-down'),
    'nn': ('nose/nose-nostrils-width-incr', 'nose/nose-nostrils-width-decr'), 'nt': ('nose/nose-point-width-incr', 'nose/nose-point-width-decr'),
    'nb': ('nose/nose-width1-incr', 'nose/nose-width1-decr'), 'ng': ('nose/nose-greek-incr', 'nose/nose-greek-decr'),
    'mw': ('mouth/mouth-scale-horiz-incr', 'mouth/mouth-scale-horiz-decr'), 'ul': ('mouth/mouth-upperlip-volume-incr', 'mouth/mouth-upperlip-volume-decr'),
    'll': ('mouth/mouth-lowerlip-volume-incr', 'mouth/mouth-lowerlip-volume-decr'), 'uh': ('mouth/mouth-upperlip-height-incr', 'mouth/mouth-upperlip-height-decr'),
    'lh': ('mouth/mouth-lowerlip-height-incr', 'mouth/mouth-lowerlip-height-decr'), 'mc': ('mouth/mouth-angles-up', 'mouth/mouth-angles-down'),
    'my': ('mouth/mouth-trans-up', 'mouth/mouth-trans-down'), 'lf': ('mouth/mouth-laugh-lines-out', 'mouth/mouth-laugh-lines-in'),
    'es': ('eyes/{s}-eye-scale-incr', 'eyes/{s}-eye-scale-decr'), 'eo': ('eyes/{s}-eye-trans-out', 'eyes/{s}-eye-trans-in'),
    'eh': ('eyes/{s}-eye-height2-incr', 'eyes/{s}-eye-height2-decr'), 'ec': ('eyes/{s}-eye-corner1-up', 'eyes/{s}-eye-corner1-down'),
    'ed': ('eyes/{s}-eye-push1-in', 'eyes/{s}-eye-push1-out'), 'eb': ('eyes/{s}-eye-bag-incr', 'eyes/{s}-eye-bag-decr'),
    'ef': ('eyes/{s}-eye-eyefold-down', 'eyes/{s}-eye-eyefold-up'), 'ep': ('eyes/{s}-eye-epicanthus-in', 'eyes/{s}-eye-epicanthus-out'),
    'br': ('eyebrows/eyebrows-trans-forward', 'eyebrows/eyebrows-trans-backward'), 'by': ('eyebrows/eyebrows-trans-down', 'eyebrows/eyebrows-trans-up'),
    'ba': ('eyebrows/eyebrows-angle-up', 'eyebrows/eyebrows-angle-down'),
    'fh': ('forehead/forehead-scale-vert-incr', 'forehead/forehead-scale-vert-decr'), 'ft': ('forehead/forehead-trans-forward', 'forehead/forehead-trans-backward'),
    'fm': ('forehead/forehead-temple-incr', 'forehead/forehead-temple-decr'), 'fn': ('forehead/forehead-nubian-incr', 'forehead/forehead-nubian-decr'),
    'er': ('ears/{s}-ear-scale-incr', 'ears/{s}-ear-scale-decr'), 'ew': ('ears/{s}-ear-wing-incr', 'ears/{s}-ear-wing-decr'),
    'el': ('ears/{s}-ear-lobe-incr', 'ears/{s}-ear-lobe-decr'),
    'hw': ('head/head-scale-horiz-incr', 'head/head-scale-horiz-decr'), 'hv': ('head/head-scale-vert-incr', 'head/head-scale-vert-decr'),
    'hd': ('head/head-scale-depth-incr', 'head/head-scale-depth-decr'), 'fat': ('head/head-fat-incr', 'head/head-fat-decr'),
    'age': ('head/head-age-incr', 'head/head-age-decr'),
    'sq': ('head/head-square', None), 'ov': ('head/head-oval', None), 'ro': ('head/head-round', None), 're': ('head/head-rectangular', None),
    'tr': ('head/head-triangular', None), 'it': ('head/head-invertedtriangular', None), 'di': ('head/head-diamond', None),
    'nk': ('neck/neck-scale-horiz-incr', 'neck/neck-scale-horiz-decr'), 'kz': ('neck/neck-scale-depth-incr', 'neck/neck-scale-depth-decr'),
}


def feats(X, f, side=None):
    for k, v in f.items():
        a = C[k][0 if v > 0 else 1]
        for s in ('lr' if '{s}' in a else ' '): add(X, a.replace('{s}', s), abs(v))
    return X


# имя: (доли европа/африка/азия, старость, мышцы, вес, черты, перекосы, какая кожа)
L = {
    # светлые
    'Sports_Male_02': ((1, 0, 0), .04, .75, .42, dict(re=.55, ch=.35, nl=.2, nb=-.4, jw=.25, fh=.2, ed=.35), {'nose-1-l': .5, 'mouth-1-r': .4}, 'y'),
    'Sports_Male_04': ((.92, 0, .08), .10, .85, .56, dict(sq=.4, jb=.6, nw=.25, nl=-.25, nk=.6, br=.4, lh=-.2, nt=.3), {'jaw-1-l': .5, 'brown-1-r': .5}, 'm'),
    'Business_Male_03': ((1, 0, 0), .0, .5, .30, dict(it=.6, jw=-.5, chh=-.3, nl=.1, nt=-.4, es=.35, ew=.5, nk=-.5, fat=-.4), {'eye-1-l': .4, 'nose-2-r': .5}, 'y'),
    'Business_Male_06': ((.85, .15, 0), .05, .7, .42, dict(ov=.5, nh=.45, nd=.35, nl=.2, ck=.4, mw=.25, by=.35, ch=.15), {'nose-3-l': .6, 'cheek-1-r': .4}, 'y2'),
    'Male_Adult_01': ((1, 0, 0), .07, .6, .40, dict(nh=.7, nl=.45, nd=.45, np=-.35, ck=.6, ci=-.5, jw=-.1, fh=.1), {'nose-1-r': .7, 'jaw-2-l': .4}, 'y2'),
    'Male_Adult_02': ((1, 0, 0), .02, .6, .62, dict(ro=.65, nl=-.4, np=.45, nt=.3, ew=.8, er=.3, cv=.4, ch=-.2), {'ear-1-l': .6, 'mouth-2-l': .4}, 'y'),
    'Male_Adult_06': ((.9, .1, 0), .03, .65, .36, dict(tr=.4, jw=.35, nl=.1, nb=.2, ul=.3, ll=.3, es=.2, ed=-.2, fm=-.3), {'eye-3-r': .4, 'temple-1-l': .5}, 'y2'),
    'Male_Adult_08': ((.75, .2, .05), .08, .8, .45, dict(re=.3, sq=.15, ch=.4, cl=.6, nd=.2, nw=.15, by=.4, br=.35, mw=.2), {'nose-2-l': .4, 'brown-2-l': .5}, 'm'),
    'Male_Adult_11': ((1, 0, 0), .0, .55, .34, dict(ov=.6, hv=.08, nl=.35, nw=-.35, ul=-.4, chh=.35, fh=.4, eo=-.25), {'mouth-1-l': .5, 'cheek-2-r': .5}, 'y'),
    'Male_Adult_20': ((.95, 0, .05), .16, .75, .50, dict(di=.6, ck=.7, nl=.15, nc=-.4, jb=-.3, eb=.3, lf=.4, ef=.35), {'jaw-1-r': .5, 'eye-2-l': .4}, 'm'),
    'Police_Male_06': ((1, 0, 0), .10, .9, .58, dict(sq=.3, re=.3, jb=.7, ch=.5, nk=.8, nb=.45, nw=.15, br=.6, es=-.3, ul=-.3), {'nose-4-l': .6, 'top-1-r': .5}, 'm'),
    'Sports_Male_01': ((.8, 0, .2), .02, .65, .46, dict(ro=.3, ck=.5, nl=-.15, nc=-.5, nt=-.2, mw=.15, es=.15, ec=.3, ch=.1), {'temple-2-r': .5, 'mouth-2-r': .4}, 'y'),
    'Police_Male_07': ((1, 0, 0), .34, .7, .52, dict(re=.5, nl=.4, nh=.35, np=-.3, eb=.6, lf=.6, er=.4, el=.5, ci=-.4), {'nose-1-l': .6, 'jaw-3-r': .5}, 'o'),
    'Male_Adult_16': ((.9, .1, 0), .0, .5, .28, dict(it=.35, ov=.3, jw=-.4, jb=-.4, nl=.25, nw=-.2, nk=-.6, es=.4, ul=.2, ew=.35), {'ear-2-r': .5, 'eye-5-l': .4}, 'y'),
    'Business_Male_01': ((1, 0, 0), .13, .6, .66, dict(ro=.4, sq=.35, fat=.4, nw=.35, nt=.5, nl=-.1, lh=.2, jd=.3, eb=.25), {'cheek-1-l': .5, 'nose-3-r': .5}, 'm'),
    # средние: юг Европы, Магриб, Ближний Восток, Латинская Америка
    'Male_Adult_07': ((.6, .25, .15), .05, .7, .42, dict(ck=.45, nl=.1, nw=.2, ul=.3, ll=.35, by=.35, ch=.2, jw=.15), {'nose-2-r': .5, 'brown-1-l': .5}, 'y2'),
    'Business_Male_05': ((.35, .65, 0), .04, .75, .40, dict(ov=.4, nl=.2, nw=-.25, ck=.5, jw=.2, ul=-.1, fh=.15, ch=.3), {'jaw-2-r': .4, 'eye-1-r': .4}, 'a2'),
    'Male_Adult_04': ((.45, .5, .05), .02, .7, .46, dict(ro=.25, di=.3, nl=-.2, nn=.3, ll=.2, es=.25, ck=.3, fm=.3), {'mouth-1-r': .5, 'temple-1-r': .4}, 'a2'),
    # тёмные
    'Male_Adult_12': ((0, 1, 0), .03, .85, .44, dict(sq=.25, jb=.35, nw=.3, nn=.3, br=.3, ck=.4, ch=.25, ul=.1), {'nose-1-l': .5, 'cheek-2-l': .4}, 'a'),
    'Sports_Male_03': ((.1, .9, 0), .0, .65, .32, dict(it=.4, hv=.12, nl=.3, nw=-.35, ck=.6, ci=-.4, chh=.2, fh=.35, nk=-.3, ul=-.2), {'eye-2-r': .5, 'mouth-2-l': .4}, 'a'),
    'Medical_Male_02': ((.05, .95, 0), .12, .9, .60, dict(ro=.5, fat=.2, nw=.45, nt=.4, nk=.8, jw=.4, ll=.3, eb=.3, by=.3), {'jaw-1-l': .5, 'ear-3-r': .4}, 'a2'),
    # постарше
    'Business_Male_04': ((.95, .05, 0), .42, .6, .46, dict(ov=.35, nl=.35, nd=.3, nh=.3, eb=.5, lf=.6, ci=-.5, ul=-.35, fh=.3), {'nose-2-l': .5, 'mouth-1-l': .4}, 'o'),
    'Male_Adult_13': ((.8, .1, .1), .38, .75, .62, dict(sq=.35, ro=.2, nw=.4, nt=.4, jd=.4, lf=.5, eb=.45, nk=.5, br=.3), {'nose-4-r': .5, 'eye-4-l': .4}, 'o'),
    'Medical_Male_01': ((.15, .85, 0), .40, .7, .54, dict(re=.4, nw=.2, lf=.5, eb=.5, ck=.3, ci=-.3, fh=.35), {'brown-2-r': .5, 'jaw-2-l': .4}, 'am'),
    # восток Азии
    'Business_Male_02': ((.05, 0, .95), .04, .6, .40, dict(ov=.4, nl=.1, nb=-.1, jw=.15, ck=.3, ch=.25, mw=.1), {'nose-1-r': .4, 'eye-3-l': .4}, 's'),
    'Male_Adult_09': ((.1, 0, .9), .02, .65, .52, dict(ro=.5, ck=.6, nw=.25, jb=.3, ul=.15, nl=-.1, ch=.1), {'cheek-1-l': .4, 'mouth-2-r': .5}, 's'),
    'Male_Adult_10': ((.25, 0, .75), .14, .6, .36, dict(di=.4, re=.2, nl=.3, nh=.2, ci=-.3, ch=.35, nb=-.2, eb=.25), {'jaw-1-r': .4, 'temple-2-l': .4}, 'sm'),
    # ещё один европеец для смесей
    'Male_Adult_05': ((.7, .3, 0), .02, .7, .42, dict(ov=.3, ck=.35, nl=.15, ll=.3, ul=.2, jw=.1), {'nose-3-l': .5}, 'y2'),
}
# женщины: журналистки, сотрудницы клуба, гостьи церемоний
L.update({
    'Business_Female_01': ((1, 0, 0), .05, .5, .42, dict(ov=.4, nl=.1, nw=-.2, ck=.4, ul=.2, ll=.2, es=.2), {'nose-1-l': .4}, 'fy'),
    'Business_Female_02': ((.95, 0, .05), .20, .5, .46, dict(re=.3, nh=.25, nl=.2, jw=.2, eb=.2, lf=.2, ul=-.2), {'mouth-1-r': .4}, 'fm'),
    'Business_Female_03': ((.05, .95, 0), .03, .55, .42, dict(ov=.3, ck=.5, nw=-.1, ul=.1, hv=.1, es=.2), {'eye-1-l': .4}, 'fa'),
    'Business_Female_04': ((.05, 0, .95), .02, .5, .38, dict(ov=.3, ck=.2, nl=.1, jw=-.2, ch=.2), {'nose-1-r': .4}, 'fs'),
    'Female_Adult_02': ((.7, .25, .05), .02, .5, .40, dict(di=.4, ck=.5, nl=.15, ll=.35, ul=.3, by=-.2), {'cheek-1-l': .4}, 'fy'),
    'Female_Adult_05': ((1, 0, 0), .0, .45, .36, dict(it=.4, jw=-.3, nt=-.3, np=.35, es=.3, fh=.2), {'eye-2-r': .4}, 'fy'),
    'Female_Adult_07': ((.9, .1, 0), .28, .5, .56, dict(ro=.4, cv=.3, nw=.15, eb=.3, lf=.35), {'nose-2-l': .4}, 'fm'),
    'Female_Adult_11': ((.4, .6, 0), .04, .5, .45, dict(ro=.25, nw=.05, ck=.35, ll=.3, es=.25, ch=.1), {'mouth-2-l': .4}, 'fa'),
})


def face(k):
    e, old, mus, wt, f, a, sk = L[k]
    X = person(e, old, mus, wt, sex='female' if 'Female' in k else 'male'); feats(X, f)
    for n, v in a.items(): add(X, 'asym/asym-' + n, v * 1.0)
    return X


if __name__ == '__main__':
    import sys
    if len(sys.argv) > 1: sheet([face(k) for k in L if sys.argv[1] in k], '/tmp/k/v2.jpg', (0, -.75, -1.57), 2, 120, 290, 360, 1.3); sys.exit()
    K = list(L); h = len(K) // 2
    sheet([face(k) for k in K[:h]], '/tmp/k/v2.jpg', (0, -.75, -1.57), 3, 120, 290, 360, 1.3)
    sheet([face(k) for k in K[h:]], '/tmp/k/v3.jpg', (0, -.75, -1.57), 3, 120, 290, 360, 1.3)
