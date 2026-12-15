// A browser and an offline Node build may disagree on the last bit
// of sin(). Use the same address when the centres are visually identical.
// A grid slightly finer than two millimetres resolves adjacent shop panes.
export const address=p=>p.map(x=>Math.round(x*512)).join(',')
