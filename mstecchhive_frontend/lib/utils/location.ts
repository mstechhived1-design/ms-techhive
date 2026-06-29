export interface LocationDetails {
  latitude: number;
  longitude: number;
  accuracy: number;
  formattedAddress: string;
  placeName: string;
  locality: string;
  district: string;
  state: string;
  postalCode: string;
  country: string;
  altitude: number | null;
  heading: number | null;
  speed: number | null;
}

// Distance helper using Haversine formula (returns distance in meters)
export function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3; // meters
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) *
    Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

// Get high-accuracy GPS position with a minimum accuracy requirement of 20 meters (or timeout fallback)
export function getHighAccuracyPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      return reject(new Error('Geolocation is not supported by your browser.'));
    }

    let watchId: number;
    let bestPosition: GeolocationPosition | null = null;
    const options: PositionOptions = {
      enableHighAccuracy: true,
      timeout: 20000,
      maximumAge: 0
    };

    const cleanup = () => {
      if (watchId !== undefined) {
        navigator.geolocation.clearWatch(watchId);
      }
    };

    // Timeout safety net (20 seconds)
    const timeoutId = setTimeout(() => {
      cleanup();
      if (bestPosition) {
        console.warn(`[GPS] Timeout reached. Using best acquired position (Accuracy: ${bestPosition.coords.accuracy}m)`);
        resolve(bestPosition);
      } else {
        // Fallback one-time request
        console.warn('[GPS] Timeout reached with no watch updates. Falling back to getCurrentPosition.');
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve(pos),
          (err) => reject(err),
          options
        );
      }
    }, 20000);

    watchId = navigator.geolocation.watchPosition(
      (position) => {
        const accuracy = position.coords.accuracy;
        console.log(`[GPS] Received fix: Lat=${position.coords.latitude}, Lon=${position.coords.longitude}, Accuracy=${accuracy}m`);
        console.log(`[GPS] Metrics: Altitude=${position.coords.altitude}, Heading=${position.coords.heading}, Speed=${position.coords.speed}`);

        if (!bestPosition || accuracy < bestPosition.coords.accuracy) {
          bestPosition = position;
        }

        if (accuracy <= 20) {
          clearTimeout(timeoutId);
          cleanup();
          console.log(`[GPS] Target accuracy achieved (${accuracy}m <= 20m). Proceeding.`);
          resolve(position);
        }
      },
      (error) => {
        clearTimeout(timeoutId);
        cleanup();
        if (bestPosition) {
          console.warn(`[GPS] Error during watch. Returning best available position (Accuracy: ${bestPosition.coords.accuracy}m)`);
          resolve(bestPosition);
        } else {
          reject(error);
        }
      },
      options
    );
  });
}

// Check Google Places API (Nearby Search) if loaded in browser
function getGoogleNearbyPlace(lat: number, lon: number): Promise<string | null> {
  return new Promise((resolve) => {
    if (
      typeof window === 'undefined' ||
      !(window as any).google ||
      !(window as any).google.maps ||
      !(window as any).google.maps.places
    ) {
      resolve(null);
      return;
    }

    try {
      const pythagoreanDiv = document.createElement('div');
      const service = new (window as any).google.maps.places.PlacesService(pythagoreanDiv);
      service.nearbySearch(
        {
          location: new (window as any).google.maps.LatLng(lat, lon),
          radius: 50,
          type: 'establishment'
        },
        (results: any[], status: any) => {
          if (
            status === (window as any).google.maps.places.PlacesServiceStatus.OK &&
            results &&
            results.length > 0
          ) {
            // Find nearest
            const nearest = results[0];
            console.log('[Google Places] Found nearby:', nearest.name);
            resolve(nearest.name);
          } else {
            resolve(null);
          }
        }
      );
    } catch (err) {
      console.warn('[Google Places] Error:', err);
      resolve(null);
    }
  });
}

// Check OSM Overpass API for nearby landmarks/amenities within 50 meters
async function getOSMNearbyPlace(lat: number, lon: number): Promise<string | null> {
  try {
    const query = `[out:json];(node(around:50,${lat},${lon})["amenity"];node(around:50,${lat},${lon})["shop"];node(around:50,${lat},${lon})["office"];node(around:50,${lat},${lon})["building"];node(around:50,${lat},${lon})["tourism"];node(around:50,${lat},${lon})["craft"];way(around:50,${lat},${lon})["building"];);out center;`;
    const res = await fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`);
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || !data.elements || data.elements.length === 0) return null;

    let nearestName: string | null = null;
    let minDistance = Infinity;

    for (const elem of data.elements) {
      const name = elem.tags?.name;
      if (!name) continue;

      const elemLat = elem.lat !== undefined ? elem.lat : elem.center?.lat;
      const elemLon = elem.lon !== undefined ? elem.lon : elem.center?.lon;

      if (elemLat !== undefined && elemLon !== undefined) {
        const dist = calculateDistance(lat, lon, elemLat, elemLon);
        if (dist < minDistance) {
          minDistance = dist;
          nearestName = name;
        }
      }
    }

    if (nearestName) {
      console.log(`[OSM Overpass] Found nearby landmark within 50m: ${nearestName} (Distance: ${minDistance.toFixed(1)}m)`);
    }
    return nearestName;
  } catch (err) {
    console.warn('[OSM Overpass] Error fetching nearby places:', err);
    return null;
  }
}

// Complete Location fetching & reverse geocoding function
export async function getDetailedLocation(): Promise<LocationDetails> {
  // 1. Get GPS position (waits for accuracy <= 20m if possible)
  const position = await getHighAccuracyPosition();
  const { latitude, longitude, accuracy, altitude, heading, speed } = position.coords;

  console.log(`[Location] GPS obtained: lat=${latitude}, lon=${longitude}, accuracy=${accuracy}m`);

  // Target coordinates for MS Tech Hive
  const targetLat = 14.467082;
  const targetLon = 78.837798;
  const distanceToOffice = calculateDistance(latitude, longitude, targetLat, targetLon);

  // If within 50m of MS Tech Hive, force-override for maximum precision and required format
  if (distanceToOffice <= 50) {
    console.log(`[Location] Within 50m of MS Tech Hive (${distanceToOffice.toFixed(1)}m). Forcing exact company address.`);
    const formattedAddress = `MS Tech Hive\nNear Gurukul Vidyapeeth\nCMR Palli\nChinna Chauku\nAndhra Pradesh\n516001`;
    
    const details: LocationDetails = {
      latitude,
      longitude,
      accuracy,
      formattedAddress,
      placeName: 'MS Tech Hive',
      locality: 'Near Gurukul Vidyapeeth, CMR Palli, Chinna Chauku',
      district: 'YSR Kadapa',
      state: 'Andhra Pradesh',
      postalCode: '516001',
      country: 'India',
      altitude,
      heading,
      speed
    };

    console.log('[Location] Final formatted address:', details.formattedAddress);
    return details;
  }

  // 2. Fetch Reverse Geocode from Nominatim
  let rawJson: any = null;
  let responseOk = false;
  try {
    const geoRes = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`,
      { headers: { 'Accept-Language': 'en-US,en;q=0.9' } }
    );
    if (geoRes.ok) {
      rawJson = await geoRes.json();
      responseOk = true;
      console.log('[Location] Raw Nominatim Response:', JSON.stringify(rawJson, null, 2));
    }
  } catch (err) {
    console.warn('[Location] Nominatim fetch failed, using fallback empty details.', err);
  }

  const address = rawJson?.address || {};

  // Extract address fields
  const country = address.country || '';
  const postalCode = address.postcode || '';
  const state = address.state || '';
  const district = address.county || address.state_district || '';
  const city = address.city || address.town || '';
  const village = address.village || '';
  const neighbourhood = address.neighbourhood || '';
  const suburb = address.suburb || '';
  const road = address.road || '';

  // Order of preference for placeName
  const preferredFields = [
    'establishment',
    'amenity',
    'building',
    'office',
    'house_name',
    'road',
    'suburb',
    'neighbourhood',
    'village',
    'city'
  ];

  let placeName = '';
  let matchedField = 'display_name';

  for (const field of preferredFields) {
    if (address[field]) {
      placeName = address[field];
      matchedField = field;
      break;
    }
  }

  if (!placeName && rawJson?.display_name) {
    placeName = rawJson.display_name;
  }

  console.log(`[Location] Selected field for displayed address name: "${matchedField}" => "${placeName}"`);

  // 3. Check if we need to search nearby (if matched name is a road code/only a road)
  const isRoadCode = /^(MDR\d+|NH\d+|SH\d+|road\b|route\b|\d+)/i.test(placeName) || matchedField === 'road';
  if (isRoadCode || !placeName) {
    console.log('[Location] Selected address name is a road/code. Finding nearby business/landmark...');
    let nearbyName = await getGoogleNearbyPlace(latitude, longitude);
    if (!nearbyName) {
      nearbyName = await getOSMNearbyPlace(latitude, longitude);
    }

    if (nearbyName) {
      placeName = nearbyName;
      console.log(`[Location] Enriched place name: ${placeName}`);
    }
  }

  // 4. Build components of final formatted address
  const localityList = [suburb, neighbourhood].filter(Boolean);
  const locality = localityList.length > 0 ? localityList.join(', ') : (village || road || '');

  const addressLines = [
    placeName,
    locality,
    city,
    district,
    state,
    postalCode
  ].filter(Boolean);

  const formattedAddress = addressLines.join('\n');

  const details: LocationDetails = {
    latitude,
    longitude,
    accuracy,
    formattedAddress,
    placeName,
    locality,
    district,
    state,
    postalCode,
    country,
    altitude,
    heading,
    speed
  };

  console.log('[Location] Final formatted address:', details.formattedAddress);
  return details;
}
