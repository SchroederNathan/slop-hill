// Local radiance and distance fields for polished objects in enclosed
// spaces. Interiors are captured at shoulder height, just clear of the
// subject. The smaller radius limits reflection leakage across partitions.
export const indoor=[
  // Last Stop, including the four window tables and the kitchen pass.
  ...[13.719,16.244,18.769,21.294].map(x=>[x,1.435,25.342,2.24]),
  [15.851,1.441,13.66,3.66],[15.902,1.777,16.21,2.234],
  [15.93,1.602,19.32,3.19],[17.937,1.667,14.988,3.43],
  // St Irene, Gull Line, the Hesper and the camera shop.
  [33.97,1.516,-12.823,2.17],[36.028,1.64,-12.78,2.17],
  [-33.417,9.17,2.79,2.161],[-36.642,19.287,-46.714,3.344],
  [-36.064,19.221,-53.784,3.347],
  [22.729,1.671,96.773,4.21],[24.107,1.635,105.876,3.271],
  // The bakery, sorting room, relief shelter and cinema foyer.
  [36.795,1.615,15.91,4.7],[-129.837,2.07,21.471,6.423],
  [-2.868,1.453,146.976,3.121],[-29.79,1.496,51.783,4.17],
  // Light station and floatplane.
  [18.661,1.764,-20.125,4.275],[95.697,2.857,37.198,2.892],
  // Field recordings and the workroom overlooking the north channel.
  [-134.221,3.963,-158.719,4.404],[-140.461,3.958,-144.247,5.519],[-129.772,3.904,-150.835,5.914],
]

