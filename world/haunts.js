// A circuit is authored in street coordinates. At registration we resolve
// the actual walking level, so the railway, decks and road can overlap.
const pickedUp=2**35,clinic=2,film=2**14,tag=2**27,exchange=2**15
const clerk='Clerk',creel='Creel',toller='Toller'
const pavements=[
  // South square. Nobody is between Kit and the call box on the first visit.
  [clerk,[1.7,69],[4.56,80.2],1,pickedUp],
  [creel,[-14.7,80.4],[-8.84,83.23],.91,pickedUp],
  [clerk,[29.2,88.66],[45.7,89.7],.946,pickedUp],
  [toller,[1.2,105.7],[2.3,92.65],1.032,tag],
  // Quay Street and the steps of the exchange.
  [creel,[-5.56,49.1],[.944,43.74],.953],
  [clerk,[2.3,17.3],[1.41,29.66]],
  [clerk,[24.98,1.7],[32.5,-6.33],1.023],
  [creel,[44.42,2.61],[40.53,-6.16],.973],
  [toller,[9.11,-22.44],[7.55,-7.32],1.06,clinic],
  [clerk,[51.7,-28.3],[38.13,-33.4],.923],
  [creel,[2.63,-11.55],[-.97,-17.86],1.119],
  [clerk,[11.8,52.24],[22.7,55.58],.972,film],
  // Buoy Lane, the Orpheum, West Shore and the cold store.
  [clerk,[-19.43,49.91],[-12.7,50.47],1.056],
  [clerk,[-44.3,34.98],[-33.76,38.19],.941],
  [creel,[-54.7,64.23],[-55.6,54.81],.921],
  [creel,[-51.89,81.1],[-39.8,83.71],.931],
  [toller,[-62.2,32.1],[-78.1,36.8],1.09],
  [clerk,[-99.65,20.21],[-99.87,36.46]],
  [creel,[-107.61,60.7],[-109.7,42.23],.957],
  [clerk,[-130.91,36.88],[-123.21,34.94],1.041],
  [creel,[-149,33.29],[-148.67,20.25],.926],
  [toller,[-88.17,68.89],[-78.12,67.48],.942,film],
  [clerk,[-68.34,102.13],[-65.5,112.77],.976],
  // Eastern wards and St. Clair.
  [toller,[66.7,53.9],[62.2,65.37],.956],
  [clerk,[71.33,85.27],[55.99,79.44],1.033],
  [creel,[96.81,91.82],[91.47,81.73],1.11],
  [toller,[113.73,86.9],[123.1,90.4],1.13,exchange],
  [clerk,[142.6,84.4],[139.9,74.51],.979],
  [clerk,[96.71,43.25],[95.22,56.95],1.037],
  [creel,[58.66,28.52],[67.11,19.3],.94,exchange],
  [clerk,[104.24,116.81],[101.82,124.44],.933],
  [toller,[34.91,115],[31.77,111.45],.973,exchange],
  [creel,[-14.54,114.33],[-34.14,116.47],1.043],
  // Harbour patrols. Leave the long spans and the top storeys quiet.
  [toller,[-58.71,4.77],[-46.1,2.77],1.074],
  [creel,[-97.52,-7.81],[-108.1,-6.88],1.119],
  [clerk,[-146.34,-23.74],[-154.36,-26.7],.958],
  [creel,[-82.91,-48.66],[-78.35,-34.51],.909],
  [clerk,[-102.21,-74.68],[-82.34,-75.392],.92],
  [toller,[-12.51,-76.5],[1.26,-76.71],.933],
  [clerk,[2.71,-46.1],[1.79,-33.39],1.059],
  [clerk,[94.21,-42.47],[91.1,-61.33],1.019],
  [creel,[127.01,-76.75],[108.87,-74.33],.92],
  [clerk,[112.44,-96.06],[111.28,-110.07],.948],
  [toller,[113.67,-12.42],[102.18,-7.32],1.077],
  [creel,[-9.11,-3.41,12.62],[-15.7,-9.47,12.62],.87],
  [clerk,[-70.11,3.66,7.5],[-81.7,3.66,7.5],1.046],
]
// Each rest position faces a way back out. Stopping in the ring of
// light records a place to wake up without losing evidence.
export const refuges=[
  ['South Square',10.72,89,.02,2.862,.27],
  ['Wexler Photo',23.4,96.2,.15,3.62,.068],
  ['Quay Street',-4.05,24.17,0,2.657,-1.335],
  ['Last Stop Diner',14.6,18.42,.15,4.15,1.065],
  ['St. Irene',34.5,-12.07,.15,3.913,2.99],
  ['The Orpheum',-33.52,53,.15,3.522,-1.766],
  ['West Shore',-125.85,30.02,.02,3.13,2.88],
  ['The Exchange',17.07,-20.3,.15,3.38,3.111],
  ['St. Clair',121,101.53,.19,4.341,-2.921],
  ['Hesper',-37.81,-47.25,17.69,3.422,-1.48],
  ['Echo Rock',-134.25,-156.82,2.59,5.71,3.14],
  ['Winter Garden',-112.71,99.89,4.27,4.57,2.99],
  ['Glassy Point',55.76,-150.6,24.66,4.12,1.183],
  ['The belfry',110.71,101.21,30.78,3.03,-1.68],
]
export function populateStreets(world){
  const snap=([x,z,y=0])=>{
    const lookup=world.harbour.nearest([x,y,z],3)
    if(!lookup)throw Error(`No floor by ${x}, ${y}, ${z}`)
    return lookup.p
  }
  world.haunts=pavements.map(([kind,from,to,scale=1,requires=0])=>{
    const here=snap(from),end=snap(to)
    const yaw=Math.atan2(end[0]-here[0],end[2]-here[2])
    return {kind,here,end,scale,requires,yaw}
  })
  world.shelters=refuges.map(([name,x,z,y,radius,yaw])=>({name,point:snap([x,z,y]),radius,yaw}))
  return world
}
