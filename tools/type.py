"""Fetch the open source type used for the city, the field map and captions."""
from sources import fetch,Path
from concurrent.futures import ThreadPoolExecutor
from fontTools import subset
from fontTools.ttLib import TTFont

fonts={
 'cormorantgaramond':['CormorantGaramond[wght]'],
 'barlowcondensed':['BarlowCondensed-Black','BarlowCondensed-SemiBold','BarlowCondensed-ExtraBoldItalic'],
 'librebaskerville':['LibreBaskerville[wght]'],
 'lobster':['Lobster-Regular'],
 'spacemono':['SpaceMono-Regular','SpaceMono-Bold'],
 'alfaslabone':['AlfaSlabOne-Regular'],
 'kalam':['Kalam-Bold'],
 'caveat':['Caveat[wght]']
}
def family(k):
    pre='https://raw.githubusercontent.com/google/fonts/main/ofl/'+k+'/'
    target=Path('.work/type')
    for n in fonts[k]:
        name=n+'.ttf'
        fetch(pre+name.replace('[','%5B').replace(']','%5D'),target/name)
    lic=Path('public/licenses')/(k+'.txt')
    fetch(pre+'OFL.txt',lic)
    print('verified',k)
if __name__=='__main__':
    with ThreadPoolExecutor(4) as pool:
        jobs=[(k,pool.submit(family,k)) for k in fonts]
        for k,j in jobs:
            j.result()
    out=Path('public/type')
    out.mkdir(exist_ok=True)
    font=TTFont('.work/type/CormorantGaramond[wght].ttf',recalcTimestamp=False)
    pack=subset.Subsetter()
    pack.populate(unicodes=[*range(0x20,0x180),*range(0x2000,0x2070),0x2192,0x2190])
    pack.subset(font)
    font.flavor='woff2'
    font.save(out/'inscription.woff2')
    for style,n in [('head','BarlowCondensed-Black'),('type','SpaceMono-Regular'),('text','BarlowCondensed-SemiBold'),('script','Caveat[wght]')]:
        font=TTFont('.work/type/'+n+'.ttf',recalcTimestamp=False)
        font.flavor='woff2'
        font.save(out/(style+'.woff2'))
