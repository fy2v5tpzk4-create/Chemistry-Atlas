"""Independent formula parser, atom ledger and qualitative checks on the export."""
from collections import Counter
from pathlib import Path
import json
import re

data = json.loads(Path('dist/database.json').read_text())
species = {s['id']: s for s in data['chemicals']}
# Conventional rounded school-table values, g/mol
weights = dict(H=1.008, C=12.01, O=16, N=14.01, P=30.97, S=32.06,
               Na=22.99, K=39.10, Ca=40.08, Mg=24.31, Al=26.98, Mn=54.94,
               Fe=55.85, Co=58.93, Ni=58.69, Cu=63.55, Zn=65.38, Ag=107.87,
               Ba=137.33, Cl=35.45, Br=79.90, I=126.90)

def parse(formula):
    if '·' in formula:
        base, water = formula.split('·')
        factor, unit = re.fullmatch(r'(\d+)(H2O)', water).groups()
        return parse(base) + Counter({k:v*int(factor) for k,v in parse(unit).items()})
    stack = [Counter()]
    tokens = re.findall(r'[A-Z][a-z]?|[()]|[0-9]+', formula)
    assert ''.join(tokens) == formula
    for i, token in enumerate(tokens):
        if token == '(':
            stack.append(Counter())
        elif not token.isnumeric():
            nxt = tokens[i+1] if i+1 < len(tokens) else ''
            factor = int(nxt) if nxt.isnumeric() else 1
            group = stack.pop() if token == ')' else {token: 1}
            for elem, count in group.items():
                stack[-1][elem] += factor*count
    assert len(stack) == 1
    return stack.pop()

def ledger(side):
    return sum((Counter({e: c*n for e, c in parse(k).items()}) for k,n in side.items()), Counter())

def precipitate(k):
    # The model treats sparingly soluble calcium sulfate as a solid.
    if k.startswith(('Na', 'K')):
        return False
    if k.startswith('Ag'):
        return k in ('AgCl','AgBr','AgI','Ag2CO3','Ag3PO4')
    if k.endswith('(OH)2') or k.endswith('(OH)3'):
        return not k.startswith(('Ca','Ba'))
    return k in ('CaSO4','BaSO4') or 'PO4' in k or 'CO3' in k

for key, s in species.items():
    counts = parse(key)
    assert counts == s['atoms'], key
    assert abs(sum(weights[e]*n for e,n in counts.items())-s['M']) < .05, key
for rule in data['rules']:
    lhs, rhs = rule['reactants'],rule['products']
    assert ledger(lhs) == ledger(rhs), rule
    assert all(isinstance(n,int) and n>0 for n in [*lhs.values(),*rhs.values()]),rule
    if rule['type']=='precipitation':
        assert all(species[k]['phase']=='aq' for k in lhs),rule
        assert {k for k in rhs if precipitate(k)} == {k for k in rhs if species[k]['phase']=='s'} != set(),rule
    if rule['type']=='displacement':
        activity = ['Mg','Zn','Fe','Cu','Ag']
        donor, = set(lhs).intersection(activity)
        acceptor, = set(rhs).intersection(activity)
        assert activity.index(donor) < activity.index(acceptor)
print('Independent formula and reaction checks passed',len(species),len(data['rules']))

# Independent formal valence catalogue. Use conventional full dissociation
# for bookkeeping only. The pH solver treats hydrogen sulfate separately.
import csv
from math import gcd
cations = {'Na':1, 'K':1, 'Ca':2, 'Mg':2, 'Zn':2, 'Cu':2, 'Mn':2,
           'Ni':2, 'Co':2, 'Ag':1, 'Ba':2, 'Al':3, 'Fe':2}
anions = {'Cl':-1, 'Br':-1, 'I':-1, 'NO3':-1, 'OH':-1, 'HCO3':-1,
          'SO4':-2, 'CO3':-2, 'CH3COO':-1, 'PO4':-3, 'O':-2}
ferric = {'Fe2O3','Fe(OH)3','FeCl3','Fe2(SO4)3','Fe(NO3)3','Fe(CH3COO)3','FePO4'}
molecules = {'H2O','H2','CO2','O2','CH3COOH','C2H5OH','CH3COOC2H5',*cations}
def ions(k):
    neutral = Counter({(k,0):1})
    if k in molecules:
        return neutral
    if k == 'CuSO4·5H2O':
        assert parse(k) == parse('CuSO4') + parse('H10O5')
        return neutral
    counts = parse(k)
    m, = set(counts).intersection(cations) or {'H'}
    z = 3 if k in ferric else 1 if m == 'H' else cations[m]
    remainder = counts - Counter({m:counts[m]})
    group, = [(ion,n) for ion,q in anions.items() for n in range(1,4)
              if remainder == Counter({e:c*n for e,c in parse(ion).items()})]
    a, n = group
    assert counts[m]*z + n*anions[a] == 0, k
    if species[k]['phase']=='s':
        return neutral
    return Counter({(m,z):counts[m],(a,anions[a]):n})

forms = {k:ions(k) for k in species}
def expand(side):
    return sum((Counter({ion:m*n for ion,m in forms[k].items()}) for k,n in side.items()),Counter())
def charge(side):
    return sum(z*n for (_,z),n in side.items())
def atoms_in(side):
    return sum((Counter({e:m*n for e,m in parse(k).items()}) for (k,_),n in side.items()),Counter())
def text(side):
    return ' + '.join(('' if n==1 else str(n)+' ')+k for k,n in side.items())
def iontext(side):
    return text({k+('^'+('' if abs(z)==1 else str(abs(z)))+('+' if z>0 else '-') if z else ''):n for (k,z),n in side.items()})

checks = []
for i,r in enumerate(data['rules'],1):
    left,right=r['reactants'],r['products']
    assert gcd(*left.values(),*right.values()) == 1, i
    before,after=expand(left),expand(right)
    a,b=before-after,after-before
    assert a and b and atoms_in(a)==atoms_in(b) and charge(a)==charge(b),i
    kind=r['type']
    electrons=0
    if kind in ('displacement','metal-acid'):
        donor, = set(left) & cations.keys()
        recipient, = set(right) & (cations.keys() | {'H2'})
        electrons = left[donor]*cations[donor]
        assert electrons == right[recipient]*(2 if recipient=='H2' else cations[recipient])
        assert b[donor,cations[donor]] == left[donor]
        if recipient=='H2':
            assert a['H',1] == electrons
        else:
            assert a[recipient,cations[recipient]] == right[recipient]
    if kind=='electrolysis':
        electrons=right['Cu']*2
        assert electrons==4*right['O2']==b['H',1]==4 and a['Cu',2]==2
    if kind=='precipitation':
        assert charge(a)==0 and all(species[k]['phase']=='s' for k,z in b)
    condition={'equilibrium':'wait, K=4 demonstration','electrolysis':'electrolyze, CuSO4 / inert electrode model'}.get(kind,'aqueous contact, ideal extent')
    limits={'neutralisation':'complete stoichiometry, no kinetics','carbonate':'ideal acid equivalents, vented CO2 where formed',
            'displacement':'activity series, no side reactions','metal-acid':'dilute non-oxidising acid assumption',
            'precipitation':'ideal insoluble product, no Ksp or complexes','electrolysis':'ideal current efficiency',
            'equilibrium':'illustrative relaxation only'}[kind]
    if 'CuCO3' in left or 'CuCO3' in right: limits+=' / basic salt proxy'
    if 'CaSO4' in right: limits+=' / partial solubility neglected'
    if 'HNO3' in left and any(k.startswith('Fe') for k in left): limits+=' / formal only, competing oxidation unresolved'
    checks.append([i,kind,text(left)+' -> '+text(right),iontext(a)+' -> '+iontext(b),charge(a),charge(b),electrons,condition,limits])
with Path('dist/rule-audit.csv').open('w',encoding='utf-8-sig',newline='') as f:
    w=csv.writer(f)
    w.writerow(['row','family','balanced_formula','formal_net_ledger','left_charge','right_charge','redox_electrons','condition','limits'])
    w.writerows(checks)
print('Reduced coefficients, formal atom and charge ledgers:',len(checks),
      'nonzero net charge per side:',sum(x[4]!=0 for x in checks),
      'redox electron checks:',sum(x[6]>0 for x in checks))

# Element symbols by period, including the detached rows in atomic-number order.
order = """H He
Li Be B C N O F Ne
Na Mg Al Si P S Cl Ar
K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr
Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe
Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn
Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og""".split()
assert len(order)==118
assert [(v['number'],v['symbol']) for v in data['elements']]==list(enumerate(order,1))
print('Periodic symbols and numbers in sequence:',len(order))
