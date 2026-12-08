export type LatLng = [number, number];

/**
 * Known geographic coordinates [lat, lng] for India & Nepal destinations,
 * national parks, valleys, and transit hubs referenced in the brochure.
 */
const PLACE_COORDS: Array<[string, LatLng]> = [
  // Delhi & Golden Triangle
  ["new delhi", [28.6139, 77.209]],
  ["delhi", [28.6139, 77.209]],
  ["agra", [27.1767, 78.0081]],
  ["fatehpur sikri", [27.0945, 77.6679]],
  ["bharatpur", [27.2152, 77.503]],
  ["jaipur", [26.9124, 75.7873]],
  ["amber", [26.9855, 75.8513]],
  ["samode", [27.2056, 75.7931]],

  // Rajasthan
  ["jodhpur", [26.2389, 73.0243]],
  ["jaisalmer", [26.9157, 70.9083]],
  ["udaipur", [24.5854, 73.7125]],
  ["pushkar", [26.4897, 74.5511]],
  ["bikaner", [28.0229, 73.3119]],
  ["mandawa", [28.0539, 75.1489]],
  ["ranthambore", [26.0173, 76.5026]],
  ["mount abu", [24.5926, 72.7156]],
  ["chittorgarh", [24.8887, 74.6269]],
  ["ranakpur", [25.1157, 73.473]],
  ["rohet", [25.9617, 73.1284]],

  // North & Central India
  ["varanasi", [25.3176, 82.9739]],
  ["sarnath", [25.3762, 83.0227]],
  ["khajuraho", [24.8318, 79.9199]],
  ["orchha", [25.3519, 78.6419]],
  ["gwalior", [26.2183, 78.1828]],
  ["jhansi", [25.4484, 78.5685]],
  ["amritsar", [31.634, 74.8723]],
  ["chandigarh", [30.7333, 76.7794]],
  ["rishikesh", [30.0869, 78.2676]],
  ["haridwar", [29.9457, 78.1642]],
  ["corbett", [29.53, 78.7747]],
  ["nainital", [29.3919, 79.4542]],

  // Himachal, Kashmir & Ladakh
  ["shimla", [31.1048, 77.1734]],
  ["manali", [32.2432, 77.1892]],
  ["kullu", [31.9579, 77.1095]],
  ["kulu", [31.9579, 77.1095]],
  ["dharamshala", [32.219, 76.3234]],
  ["mcleod", [32.2426, 76.3213]],
  ["dalhousie", [32.5387, 75.971]],
  ["rohtang", [32.3716, 77.2466]],
  ["keylong", [32.571, 77.032]],
  ["sarchu", [32.9056, 77.5818]],
  ["leh", [34.1526, 77.5771]],
  ["nubra", [34.6863, 77.5673]],
  ["diskit", [34.5446, 77.5529]],
  ["turtuk", [34.8473, 76.8266]],
  ["pangong", [33.7595, 78.6674]],
  ["khardung", [34.2787, 77.6047]],
  ["lamayuru", [34.2827, 76.7738]],
  ["alchi", [34.2244, 77.1753]],
  ["kargil", [34.5539, 76.1349]],
  ["zanskar", [33.489, 76.854]],
  ["rangdum", [34.001, 76.321]],
  ["padum", [33.4659, 76.876]],
  ["srinagar", [34.0837, 74.7973]],
  ["dal lake", [34.1106, 74.8683]],
  ["gulmarg", [34.0484, 74.3805]],
  ["pahalgam", [34.0161, 75.315]],
  ["sonamarg", [34.3036, 75.2918]],

  // West & South India
  ["mumbai", [19.076, 72.8777]],
  ["elephanta", [18.9633, 72.9315]],
  ["aurangabad", [19.8762, 75.3433]],
  ["ajanta", [20.5519, 75.7033]],
  ["ellora", [20.0268, 75.1771]],
  ["goa", [15.2993, 74.124]],
  ["kochi", [9.9312, 76.2673]],
  ["cochin", [9.9312, 76.2673]],
  ["munnar", [10.0889, 77.0595]],
  ["eravikulam", [10.1976, 77.0622]],
  ["thekkady", [9.6031, 77.1615]],
  ["periyar", [9.4622, 77.2368]],
  ["alleppey", [9.4981, 76.3388]],
  ["alappuzha", [9.4981, 76.3388]],
  ["kumarakom", [9.6175, 76.4301]],
  ["varkala", [8.7379, 76.7163]],
  ["kovalam", [8.4004, 76.9787]],
  ["trivandrum", [8.5241, 76.9366]],
  ["thiruvananthapuram", [8.5241, 76.9366]],
  ["kanyakumari", [8.0883, 77.5385]],
  ["madurai", [9.9252, 78.1198]],
  ["mysore", [12.2958, 76.6394]],
  ["bangalore", [12.9716, 77.5946]],
  ["bengaluru", [12.9716, 77.5946]],
  ["chennai", [13.0827, 80.2707]],
  ["pondicherry", [11.9416, 79.8083]],
  ["ooty", [11.4102, 76.695]],

  // East India & Sikkim
  ["kolkata", [22.5726, 88.3639]],
  ["darjeeling", [27.041, 88.2663]],
  ["kalimpong", [27.0594, 88.4695]],
  ["gangtok", [27.3314, 88.6138]],
  ["pelling", [27.3198, 88.24]],

  // Nepal
  ["kathmandu", [27.7172, 85.324]],
  ["pokhara", [28.2096, 83.9856]],
  ["chitwan", [27.5291, 84.3542]],
  ["lumbini", [27.4698, 83.2757]],
  ["nagarkot", [27.7174, 85.5246]],
  ["bhaktapur", [27.671, 85.4298]],
  ["patan", [27.6644, 85.3188]],
  ["dhulikhel", [27.6221, 85.5428]],
  ["lukla", [27.6872, 86.7314]],
  ["namche", [27.8069, 86.714]],
  ["everest", [27.9881, 86.925]],
  ["annapurna", [28.5961, 83.8203]],
  ["ghorepani", [28.4017, 83.6997]],
  ["jomsom", [28.7805, 83.7239]],
  ["bandipur", [27.9344, 84.4067]],

  // Country fallbacks
  ["nepal", [27.7172, 85.324]],
  ["india", [26.9124, 75.7873]],
];

/**
 * Resolves a destination or stop name to real-world [lat, lng] coordinates.
 */
export function resolvePlaceCoords(name: string): LatLng | null {
  const lower = name.toLowerCase();
  for (const [key, coords] of PLACE_COORDS) {
    if (lower.includes(key)) {
      return coords;
    }
  }
  return null;
}
