"""June's checks on the kitchen rail. The last matches the window booth."""
from press import text,rule,canvas,rust,coal

def tickets():
    orders=[
        ('T 7','2 chowder','No bread','1 coffee'),
        ('Bar','Steak & eggs','Rare',''),
        ('T 5','3 pancakes','Home fries','Syrup'),
        ('Bar','Just coffee','Refill',''),
        ('T 6','1 eggs','Over easy','Brown toast'),
        ('Dock','6 coffees','To go',''),
        ('T 3','Grilled cheese','Chowder','2 milk'),
        ('T 4','Cherry pie','2 forks',''),
        ('T 2','1 chowder','Extra hot',''),
        ('Len','Home fries','Eggs & toast','2 sugar'),
        ('T 1','Grilled cheese','Cut triangles','2 pie   1 coffee'),
    ]
    for i,(where,*items) in enumerate(orders):
        d=canvas('check'+str(i),124,171,['#ebd4ac','#e9dcc4','#c8d6c9'][i%3])
        for x in range(0,126,7):d.rectangle((x,0,x+2,2),'#624a37')
        text('Last Stop',62,24,88,19,'cafe',rust)
        for y in [39,67,152]:rule(5,y,121,y,2,rust)
        for y in range(94,145,24):rule(5,y,121,y,1,'#9e8268')
        rule(63,40,63,67,1,rust)
        text(where,34,53,47,18,'marker',coal,angle=i*.57-3)
        text(str(364+i),92,53,37,14,'code',rust)
        for j,food in enumerate(items):
            if food:text(food,62,82+j*24,min(113,10*len(food)),19,'marker','#2f2827',angle=2-j+i%3)
        text('JUNE   /   MORROW  QUAY',63,161,104,8,'normal',coal,6)
        if i==10:
            rule(12,120,112,117,2,rust)
            rule(16,123,116,120,1,rust)

