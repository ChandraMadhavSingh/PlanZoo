import { Vendor } from './types';

export interface DeliveryLocation {
  pincode: string;
  city: string;
  state?: string;
  area?: string;
  displayName?: string;
  isDetected?: boolean;
}

// Administrative jargon regex to filter out non-locality subdivisions (tehsil, taluk, district, etc.)
export const ADMIN_REGEX = /\b(tahsil|tehsil|taluk|taluka|district|state_district|division|subdistrict|sub-district|county|circle|mandal)\b/i;

export function isAdministrativeName(str: string): boolean {
  if (!str) return false;
  return ADMIN_REGEX.test(str);
}

export function cleanAreaName(area?: string, city?: string): string {
  if (!area) return '';
  const rawParts = area.split(',').map((p) => p.trim()).filter(Boolean);
  const cleanedParts = rawParts.filter((p) => {
    if (isAdministrativeName(p)) return false;
    if (city && p.toLowerCase() === city.toLowerCase()) return false;
    if (p.toLowerCase() === 'chhattisgarh' || p.toLowerCase() === 'india') return false;
    if (/^\d{6}$/.test(p)) return false;
    return true;
  });
  return cleanedParts.join(', ').trim();
}

// Built-in rapid dictionary for Indian pincode prefixes and popular hubs
const PINCODE_PREFIX_MAP: Array<{ prefix: string; city: string; state: string }> = [
  // Chhattisgarh
  { prefix: '490', city: 'Bhilai', state: 'Chhattisgarh' },
  { prefix: '491', city: 'Durg', state: 'Chhattisgarh' },
  { prefix: '492', city: 'Raipur', state: 'Chhattisgarh' },
  { prefix: '495', city: 'Bilaspur', state: 'Chhattisgarh' },
  { prefix: '493', city: 'Raipur Rural', state: 'Chhattisgarh' },
  { prefix: '494', city: 'Jagdalpur', state: 'Chhattisgarh' },
  { prefix: '496', city: 'Raigarh', state: 'Chhattisgarh' },
  { prefix: '497', city: 'Ambikapur', state: 'Chhattisgarh' },

  // Maharashtra & Goa
  { prefix: '400', city: 'Mumbai', state: 'Maharashtra' },
  { prefix: '401', city: 'Thane / Palghar', state: 'Maharashtra' },
  { prefix: '402', city: 'Raigad', state: 'Maharashtra' },
  { prefix: '403', city: 'Panaji', state: 'Goa' },
  { prefix: '411', city: 'Pune', state: 'Maharashtra' },
  { prefix: '412', city: 'Pune Rural', state: 'Maharashtra' },
  { prefix: '422', city: 'Nashik', state: 'Maharashtra' },
  { prefix: '431', city: 'Aurangabad', state: 'Maharashtra' },
  { prefix: '440', city: 'Nagpur', state: 'Maharashtra' },

  // Delhi NCR
  { prefix: '110', city: 'Delhi NCR', state: 'Delhi' },
  { prefix: '201', city: 'Noida / Ghaziabad', state: 'Uttar Pradesh' },
  { prefix: '122', city: 'Gurgaon', state: 'Haryana' },
  { prefix: '121', city: 'Faridabad', state: 'Haryana' },

  // Karnataka
  { prefix: '560', city: 'Bengaluru', state: 'Karnataka' },
  { prefix: '561', city: 'Bengaluru Rural', state: 'Karnataka' },
  { prefix: '570', city: 'Mysuru', state: 'Karnataka' },
  { prefix: '575', city: 'Mangalore', state: 'Karnataka' },

  // Rajasthan
  { prefix: '302', city: 'Jaipur', state: 'Rajasthan' },
  { prefix: '313', city: 'Udaipur', state: 'Rajasthan' },
  { prefix: '342', city: 'Jodhpur', state: 'Rajasthan' },
  { prefix: '324', city: 'Kota', state: 'Rajasthan' },

  // Telangana & Andhra Pradesh
  { prefix: '500', city: 'Hyderabad', state: 'Telangana' },
  { prefix: '501', city: 'Ranga Reddy', state: 'Telangana' },
  { prefix: '530', city: 'Visakhapatnam', state: 'Andhra Pradesh' },
  { prefix: '520', city: 'Vijayawada', state: 'Andhra Pradesh' },

  // Tamil Nadu
  { prefix: '600', city: 'Chennai', state: 'Tamil Nadu' },
  { prefix: '641', city: 'Coimbatore', state: 'Tamil Nadu' },
  { prefix: '625', city: 'Madurai', state: 'Tamil Nadu' },

  // West Bengal
  { prefix: '700', city: 'Kolkata', state: 'West Bengal' },
  { prefix: '711', city: 'Howrah', state: 'West Bengal' },
  { prefix: '734', city: 'Siliguri', state: 'West Bengal' },

  // Gujarat
  { prefix: '380', city: 'Ahmedabad', state: 'Gujarat' },
  { prefix: '390', city: 'Vadodara', state: 'Gujarat' },
  { prefix: '395', city: 'Surat', state: 'Gujarat' },
  { prefix: '360', city: 'Rajkot', state: 'Gujarat' },

  // Madhya Pradesh
  { prefix: '452', city: 'Indore', state: 'Madhya Pradesh' },
  { prefix: '462', city: 'Bhopal', state: 'Madhya Pradesh' },
  { prefix: '482', city: 'Jabalpur', state: 'Madhya Pradesh' },
  { prefix: '474', city: 'Gwalior', state: 'Madhya Pradesh' },

  // Uttar Pradesh & Uttarakhand
  { prefix: '226', city: 'Lucknow', state: 'Uttar Pradesh' },
  { prefix: '208', city: 'Kanpur', state: 'Uttar Pradesh' },
  { prefix: '221', city: 'Varanasi', state: 'Uttar Pradesh' },
  { prefix: '282', city: 'Agra', state: 'Uttar Pradesh' },
  { prefix: '248', city: 'Dehradun', state: 'Uttarakhand' },

  // Bihar & Jharkhand
  { prefix: '800', city: 'Patna', state: 'Bihar' },
  { prefix: '834', city: 'Ranchi', state: 'Jharkhand' },
  { prefix: '831', city: 'Jamshedpur', state: 'Jharkhand' },

  // Punjab, Haryana & Chandigarh
  { prefix: '160', city: 'Chandigarh', state: 'Chandigarh' },
  { prefix: '141', city: 'Ludhiana', state: 'Punjab' },
  { prefix: '143', city: 'Amritsar', state: 'Punjab' },

  // Kerala
  { prefix: '682', city: 'Kochi', state: 'Kerala' },
  { prefix: '695', city: 'Thiruvananthapuram', state: 'Kerala' },

  // Odisha
  { prefix: '751', city: 'Bhubaneswar', state: 'Odisha' },
  { prefix: '753', city: 'Cuttack', state: 'Odisha' },
];

export const GEOGRAPHIC_HUBS = [
  // Bhilai / Durg
  { name: 'Kohka', city: 'Bhilai', state: 'Chhattisgarh', pin: '490020', lat: 21.222, lng: 81.334 },
  { name: 'Smriti Nagar', city: 'Bhilai', state: 'Chhattisgarh', pin: '490020', lat: 21.213, lng: 81.330 },
  { name: 'Nehru Nagar', city: 'Bhilai', state: 'Chhattisgarh', pin: '490020', lat: 21.218, lng: 81.348 },
  { name: 'Kurud', city: 'Bhilai', state: 'Chhattisgarh', pin: '490026', lat: 21.232, lng: 81.350 },
  { name: 'Supela', city: 'Bhilai', state: 'Chhattisgarh', pin: '490023', lat: 21.205, lng: 81.348 },
  { name: 'Vaishali Nagar', city: 'Bhilai', state: 'Chhattisgarh', pin: '490023', lat: 21.210, lng: 81.365 },
  { name: 'Civic Centre', city: 'Bhilai', state: 'Chhattisgarh', pin: '490006', lat: 21.192, lng: 81.318 },
  { name: 'Sector 6', city: 'Bhilai', state: 'Chhattisgarh', pin: '490006', lat: 21.185, lng: 81.305 },
  { name: 'Power House', city: 'Bhilai', state: 'Chhattisgarh', pin: '490001', lat: 21.198, lng: 81.365 },
  { name: 'Bhilai Charoda', city: 'Bhilai', state: 'Chhattisgarh', pin: '490024', lat: 21.220, lng: 81.395 },
  { name: 'Mohan Nagar', city: 'Durg', state: 'Chhattisgarh', pin: '491001', lat: 21.195, lng: 81.280 },
  { name: 'Padmanabhpur', city: 'Durg', state: 'Chhattisgarh', pin: '491001', lat: 21.175, lng: 81.280 },
  // Raipur
  { name: 'Pandri', city: 'Raipur', state: 'Chhattisgarh', pin: '492001', lat: 21.258, lng: 81.650 },
  { name: 'Telibandha', city: 'Raipur', state: 'Chhattisgarh', pin: '492001', lat: 21.238, lng: 81.670 },
  { name: 'Shankar Nagar', city: 'Raipur', state: 'Chhattisgarh', pin: '492002', lat: 21.252, lng: 81.672 },
  { name: 'Samta Colony', city: 'Raipur', state: 'Chhattisgarh', pin: '492006', lat: 21.250, lng: 81.615 },
  { name: 'Tatibandh', city: 'Raipur', state: 'Chhattisgarh', pin: '492010', lat: 21.255, lng: 81.560 },
  // Metros
  { name: 'Bandra', city: 'Mumbai', state: 'Maharashtra', pin: '400050', lat: 19.055, lng: 72.835 },
  { name: 'Fort', city: 'Mumbai', state: 'Maharashtra', pin: '400001', lat: 18.932, lng: 72.834 },
  { name: 'Connaught Place', city: 'Delhi NCR', state: 'Delhi', pin: '110001', lat: 28.632, lng: 77.219 },
  { name: 'Koramangala', city: 'Bengaluru', state: 'Karnataka', pin: '560034', lat: 12.935, lng: 77.624 },
  { name: 'MG Road', city: 'Bengaluru', state: 'Karnataka', pin: '560001', lat: 12.975, lng: 77.609 },
  { name: 'MI Road', city: 'Jaipur', state: 'Rajasthan', pin: '302001', lat: 26.917, lng: 75.815 },
];

export function getLocalityByCoordsOrPincode(lat: number, lng: number, pin?: string): string {
  let closest: (typeof GEOGRAPHIC_HUBS)[0] | null = null;
  let minDist = Infinity;
  for (const h of GEOGRAPHIC_HUBS) {
    const d = Math.hypot(lat - h.lat, lng - h.lng);
    if (d < minDist) {
      minDist = d;
      closest = h;
    }
  }
  // Within ~4.5 km (0.04 degrees)
  if (closest && minDist < 0.04) {
    return closest.name;
  }
  // Pincode fallback
  if (pin) {
    const pinMatch = GEOGRAPHIC_HUBS.find((h) => h.pin === pin);
    if (pinMatch) return pinMatch.name;
  }
  return '';
}

export const DEFAULT_DELIVERY_LOCATION: DeliveryLocation = {
  pincode: '490020',
  city: 'Bhilai',
  state: 'Chhattisgarh',
  area: 'Kohka',
  displayName: 'Kohka, Bhilai (490020)',
};

/**
 * Fast synchronous dictionary lookup for 6-digit Indian pincode
 */
export function resolvePincodeQuick(
  pincode: string
): { city: string; state: string; area?: string; lat?: number; lng?: number } | null {
  const pin = pincode.replace(/\D/g, '').trim();
  if (pin.length < 3) return null;

  // Exact 6-digit overrides with neighborhood hub
  if (pin === '490020') return { city: 'Bhilai', area: 'Kohka', state: 'Chhattisgarh', lat: 21.222, lng: 81.334 };
  if (pin === '490023') return { city: 'Bhilai', area: 'Supela', state: 'Chhattisgarh', lat: 21.205, lng: 81.348 };
  if (pin === '490006') return { city: 'Bhilai', area: 'Civic Centre', state: 'Chhattisgarh', lat: 21.192, lng: 81.318 };
  if (pin === '490001') return { city: 'Bhilai', area: 'Power House', state: 'Chhattisgarh', lat: 21.198, lng: 81.365 };
  if (pin === '490026') return { city: 'Bhilai', area: 'Kurud', state: 'Chhattisgarh', lat: 21.232, lng: 81.350 };
  if (pin === '490024') return { city: 'Bhilai', area: 'Charoda', state: 'Chhattisgarh', lat: 21.220, lng: 81.395 };
  if (pin === '491001') return { city: 'Durg', area: 'Durg City', state: 'Chhattisgarh', lat: 21.190, lng: 81.280 };
  if (pin === '492001') return { city: 'Raipur', area: 'Pandri', state: 'Chhattisgarh', lat: 21.258, lng: 81.650 };
  if (pin === '492002') return { city: 'Raipur', area: 'Shankar Nagar', state: 'Chhattisgarh', lat: 21.252, lng: 81.672 };
  if (pin === '400050') return { city: 'Mumbai', area: 'Bandra', state: 'Maharashtra', lat: 19.055, lng: 72.835 };
  if (pin === '400001') return { city: 'Mumbai', area: 'Fort', state: 'Maharashtra', lat: 18.932, lng: 72.834 };
  if (pin === '560001') return { city: 'Bengaluru', area: 'MG Road', state: 'Karnataka', lat: 12.975, lng: 77.609 };
  if (pin === '560034') return { city: 'Bengaluru', area: 'Koramangala', state: 'Karnataka', lat: 12.935, lng: 77.624 };
  if (pin === '110001') return { city: 'Delhi NCR', area: 'Connaught Place', state: 'Delhi', lat: 28.632, lng: 77.219 };
  if (pin === '302001') return { city: 'Jaipur', area: 'MI Road', state: 'Rajasthan', lat: 26.917, lng: 75.815 };
  if (pin === '403001') return { city: 'Panaji', state: 'Goa', lat: 15.498, lng: 73.827 };
  if (pin === '313001') return { city: 'Udaipur', state: 'Rajasthan', lat: 24.585, lng: 73.712 };

  // Prefix match (first 3 digits)
  const prefix3 = pin.slice(0, 3);
  const match = PINCODE_PREFIX_MAP.find((m) => m.prefix === prefix3);
  if (match) {
    return { city: match.city, state: match.state };
  }

  // Prefix match (first 2 digits)
  const prefix2 = pin.slice(0, 2);
  const match2 = PINCODE_PREFIX_MAP.find((m) => m.prefix.slice(0, 2) === prefix2);
  if (match2) {
    return { city: match2.city, state: match2.state };
  }

  return null;
}

/**
 * Format location label cleanly for UI buttons and header bar (strictly removes administrative jargon)
 */
export function formatLocationDisplay(loc: DeliveryLocation): string {
  if (!loc) return 'Select location';
  const city = (loc.city ? loc.city.replace(ADMIN_REGEX, '').trim() : '') || 'Bhilai';
  const cleanArea = cleanAreaName(loc.area, city);
  if (cleanArea && cleanArea.toLowerCase() !== city.toLowerCase()) {
    return `${cleanArea}, ${city}`;
  }
  if (loc.pincode) {
    const quick = resolvePincodeQuick(loc.pincode);
    if (quick?.area && quick.area.toLowerCase() !== city.toLowerCase()) {
      return `${quick.area}, ${city}`;
    }
  }
  return city;
}

/**
 * Extract true neighborhood / locality from geocoded response, discarding administrative jargon (Durg Tahsil etc.)
 */
export function extractLocalityFromGeocode(
  data: any,
  lat: number,
  lng: number,
  rawPin?: string
): {
  locality: string;
  city: string;
  state: string;
  pincode: string;
  fullAddress: string;
} {
  const addr = data?.address || {};
  let pin = (addr.postcode ? addr.postcode.replace(/\D/g, '').slice(0, 6) : '') || rawPin || '';
  if (!pin && Math.abs(lat - 21.2) < 0.6 && Math.abs(lng - 81.3) < 0.6) {
    pin = '490020';
  }

  let city = addr.city || addr.town || addr.village || addr.suburb || '';
  if (!city || isAdministrativeName(city)) {
    if (addr.state_district && !isAdministrativeName(addr.state_district)) {
      city = addr.state_district;
    } else {
      city = 'Bhilai';
    }
  }
  city = city.replace(ADMIN_REGEX, '').trim() || 'Bhilai';
  const state = addr.state || 'Chhattisgarh';

  // Candidates for neighborhood/locality/street in priority order
  const candidates: string[] = [
    addr.neighbourhood,
    addr.suburb,
    addr.residential,
    addr.road,
    addr.hamlet,
    addr.amenity,
    addr.building,
    addr.shop,
    data?.name,
  ].filter(Boolean);

  let locality = '';
  for (const c of candidates) {
    const clean = String(c).trim();
    if (isAdministrativeName(clean)) continue;
    if (clean.toLowerCase() === city.toLowerCase()) continue;
    if (clean.toLowerCase() === state.toLowerCase()) continue;
    if (/^\d{6}$/.test(clean)) continue;
    locality = clean;
    break;
  }

  // If candidate is missing, inspect display_name tokens
  if (!locality && data?.display_name) {
    const tokens = String(data.display_name)
      .split(',')
      .map((t) => t.trim())
      .filter((t) => {
        if (!t) return false;
        if (isAdministrativeName(t)) return false;
        if (t.toLowerCase() === city.toLowerCase()) return false;
        if (t.toLowerCase() === state.toLowerCase()) return false;
        if (t.toLowerCase() === 'india') return false;
        if (/^\d{6}$/.test(t)) return false;
        return true;
      });

    if (tokens.length > 0) {
      locality = tokens[0];
    }
  }

  // Geographic proximity & Pincode hub fallback (e.g. Kohka, Kurud, Supela)
  if (!locality || isAdministrativeName(locality)) {
    locality = getLocalityByCoordsOrPincode(lat, lng, pin);
  }

  if (!locality && pin) {
    const q = resolvePincodeQuick(pin);
    if (q?.area) locality = q.area;
  }

  const fullAddress =
    locality && locality.toLowerCase() !== city.toLowerCase()
      ? `${locality}, ${city}, ${state}`
      : `${city}, ${state}`;

  return {
    locality,
    city,
    state,
    pincode: pin,
    fullAddress,
  };
}

/**
 * Resolve pincode or city name with fallback to official India Post API
 */
export async function lookupLocation(input: string): Promise<DeliveryLocation> {
  const cleaned = input.trim();
  const numericPin = cleaned.replace(/\D/g, '');

  if (numericPin.length === 6) {
    const quick = resolvePincodeQuick(numericPin);
    if (quick) {
      return {
        pincode: numericPin,
        city: quick.city,
        state: quick.state,
        displayName: `${quick.city} (${numericPin})`,
      };
    }

    // Dynamic India Post API lookup for any 6-digit pincode in India
    try {
      const res = await fetch(`https://api.postalpincode.in/pincode/${numericPin}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data[0]?.Status === 'Success' && data[0]?.PostOffice?.length > 0) {
          const po = data[0].PostOffice[0];
          const city = po.District || po.Division || po.Block || po.Circle || 'India';
          const state = po.State || '';
          return {
            pincode: numericPin,
            city,
            state,
            displayName: `${city} (${numericPin})`,
          };
        }
      }
    } catch (e) {
      console.warn('India Post API error:', e);
    }

    return {
      pincode: numericPin,
      city: 'Local Area',
      displayName: `Pincode ${numericPin}`,
    };
  }

  // If input is text (city name like "Bhilai", "Mumbai", "Raipur")
  const match = PINCODE_PREFIX_MAP.find((m) => m.city.toLowerCase().includes(cleaned.toLowerCase()) || cleaned.toLowerCase().includes(m.city.toLowerCase()));
  if (match) {
    const defaultPin = match.prefix === '490' ? '490023' : `${match.prefix}001`;
    return {
      pincode: defaultPin,
      city: match.city,
      state: match.state,
      displayName: `${match.city} (${defaultPin})`,
    };
  }

  return {
    pincode: '490023',
    city: cleaned || 'Bhilai',
    state: 'Chhattisgarh',
    displayName: `${cleaned || 'Bhilai'} (490023)`,
  };
}

/**
 * Perform reverse geocoding from GPS coordinates (latitude, longitude)
 */
export async function reverseGeocode(latitude: number, longitude: number): Promise<DeliveryLocation> {
  // 1. Try OpenStreetMap Nominatim with our clean extractLocalityFromGeocode
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&accept-language=en`,
      { headers: { Accept: 'application/json', 'User-Agent': 'PlanZoo-App/1.0' } }
    );
    if (res.ok) {
      const data = await res.json();
      const extracted = extractLocalityFromGeocode(data, latitude, longitude);
      const displayName =
        extracted.locality && extracted.locality.toLowerCase() !== extracted.city.toLowerCase()
          ? `${extracted.locality}, ${extracted.city}`
          : `${extracted.city} (${extracted.pincode})`;

      return {
        pincode: extracted.pincode,
        city: extracted.city,
        state: extracted.state,
        area: extracted.locality,
        displayName,
        isDetected: true,
      };
    }
  } catch (e) {
    console.warn('Nominatim reverse geocode error:', e);
  }

  // 2. Try BigDataCloud Client Reverse Geocode
  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
    );
    if (res.ok) {
      const data = await res.json();
      const postcode = data.postcode ? data.postcode.replace(/\D/g, '').slice(0, 6) : '';
      let city = data.city || data.locality || data.principalSubdivision || 'Bhilai';
      city = city.replace(ADMIN_REGEX, '').trim() || 'Bhilai';
      const state = data.principalSubdivision || 'Chhattisgarh';
      const locality = getLocalityByCoordsOrPincode(latitude, longitude, postcode);

      const displayName =
        locality && locality.toLowerCase() !== city.toLowerCase()
          ? `${locality}, ${city}`
          : `${city} (${postcode || '490020'})`;

      return {
        pincode: postcode || '490020',
        city,
        state,
        area: locality,
        displayName,
        isDetected: true,
      };
    }
  } catch (e) {
    console.warn('BigDataCloud reverse geocode error:', e);
  }

  // 3. Geographic proximity fallback based on coordinates
  const locality = getLocalityByCoordsOrPincode(latitude, longitude, '490020') || 'Kohka';
  return {
    pincode: '490020',
    city: 'Bhilai',
    state: 'Chhattisgarh',
    area: locality,
    displayName: `${locality}, Bhilai`,
    isDetected: true,
  };
}

/**
 * Detect user's current physical location via HTML5 GPS or IP fallback
 */
export async function detectCurrentLocation(): Promise<DeliveryLocation> {
  if (typeof window === 'undefined') return DEFAULT_DELIVERY_LOCATION;

  // 1. Try HTML5 Geolocation
  if (navigator.geolocation) {
    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          timeout: 8000,
          enableHighAccuracy: true,
          maximumAge: 60000,
        });
      });

      if (pos?.coords) {
        const detected = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
        if (detected) return detected;
      }
    } catch (geoErr) {
      console.warn('HTML5 geolocation not available or denied, trying IP fallback:', geoErr);
    }
  }

  // 2. IP Geolocation Fallback
  try {
    const res = await fetch('https://ipapi.co/json/');
    if (res.ok) {
      const data = await res.json();
      const pin = data.postal ? String(data.postal).replace(/\D/g, '').slice(0, 6) : '';
      const city = data.city || 'Bhilai';
      const state = data.region || 'Chhattisgarh';

      return {
        pincode: pin && pin.length === 6 ? pin : '490023',
        city,
        state,
        displayName: `${city} (${pin && pin.length === 6 ? pin : '490023'})`,
        isDetected: true,
      };
    }
  } catch (ipErr) {
    console.warn('IP geolocation fallback failed:', ipErr);
  }

  return { ...DEFAULT_DELIVERY_LOCATION, isDetected: true };
}

/**
 * Retrieve saved location from localStorage with safe fallback
 */
export function getStoredLocation(): DeliveryLocation {
  if (typeof window === 'undefined') return DEFAULT_DELIVERY_LOCATION;

  try {
    const raw = localStorage.getItem('planzoo_delivery_location');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && (parsed.pincode || parsed.city)) {
        const city = parsed.city ? parsed.city.replace(ADMIN_REGEX, '').trim() || 'Bhilai' : 'Bhilai';
        const pincode = parsed.pincode || '490020';
        let area = cleanAreaName(parsed.area || localStorage.getItem('planzoo_location_area') || '', city);
        if (!area && pincode) {
          const quick = resolvePincodeQuick(pincode);
          if (quick?.area) area = quick.area;
        }
        const displayName = area && area.toLowerCase() !== city.toLowerCase()
          ? `${area}, ${city}`
          : `${city} (${pincode})`;

        return {
          pincode,
          city,
          state: parsed.state || 'Chhattisgarh',
          area,
          displayName,
          isDetected: Boolean(parsed.isDetected),
        };
      }
    }

    const legacyPin = localStorage.getItem('planzoo_location_pincode');
    const legacyCity = localStorage.getItem('planzoo_location_city');
    const legacyArea = localStorage.getItem('planzoo_location_area') || '';
    if (legacyPin && legacyPin.length === 6) {
      const quick = resolvePincodeQuick(legacyPin);
      const city = legacyCity ? legacyCity.replace(ADMIN_REGEX, '').trim() || 'Bhilai' : quick?.city || 'Bhilai';
      const state = quick?.state || 'Chhattisgarh';
      const area = cleanAreaName(legacyArea, city) || quick?.area || '';
      const displayName = area && area.toLowerCase() !== city.toLowerCase()
        ? `${area}, ${city}`
        : `${city} (${legacyPin})`;

      return {
        pincode: legacyPin,
        city,
        state,
        area,
        displayName,
      };
    }
  } catch {}

  return DEFAULT_DELIVERY_LOCATION;
}

/**
 * Save selected delivery location to localStorage and broadcast global change event
 */
export function saveStoredLocation(loc: DeliveryLocation): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem('planzoo_delivery_location', JSON.stringify(loc));
    localStorage.setItem('planzoo_location_pincode', loc.pincode);
    localStorage.setItem('planzoo_location_city', loc.city);
    if (loc.state) localStorage.setItem('planzoo_location_state', loc.state);
    if (loc.area) localStorage.setItem('planzoo_location_area', loc.area);

    window.dispatchEvent(
      new CustomEvent('planzoo_location_changed', {
        detail: loc,
      })
    );
  } catch (e) {
    console.error('Error saving delivery location:', e);
  }
}

/**
 * Check whether a vendor is near the customer's selected delivery location
 */
export function isVendorNearLocation(vendor: Vendor, location: DeliveryLocation): boolean {
  if (!vendor || !location) return false;

  const targetPin = (location.pincode || '').trim();
  const targetCity = (location.city || '').trim().toLowerCase();
  const targetState = (location.state || '').trim().toLowerCase();

  const vCity = (vendor.location?.city || (vendor as any).city || '').trim().toLowerCase();
  const vArea = (vendor.location?.area || (vendor as any).area || '').trim().toLowerCase();
  const vPin = (vendor.pincode || vendor.location?.pincode || '').trim();

  // 1. Direct Pincode Match (Exact or same 3-digit postal sorting district)
  if (targetPin && targetPin.length === 6) {
    if (vPin && vPin === targetPin) return true;
    if (vPin && vPin.slice(0, 3) === targetPin.slice(0, 3)) return true;
  }

  // 2. City / Area Token Match (e.g. "Bhilai" matches "Bhilai", "Bhilai / Raipur", "Bhilai-Durg")
  if (targetCity) {
    if (vCity.includes(targetCity) || targetCity.includes(vCity)) return true;
    if (vArea && (vArea.includes(targetCity) || targetCity.includes(vArea))) return true;

    // Word tokens comparison (words longer than 2 chars)
    const targetTokens = targetCity.split(/[\s,/|-]+/).map((t) => t.trim()).filter((t) => t.length > 2);
    const vendorTokens = `${vCity} ${vArea}`.split(/[\s,/|-]+/).map((t) => t.trim()).filter((t) => t.length > 2);

    for (const tt of targetTokens) {
      if (vendorTokens.some((vt) => vt.includes(tt) || tt.includes(vt))) {
        return true;
      }
    }
  }

  // 3. Area matches target city or district
  if (location.area) {
    const targetArea = location.area.trim().toLowerCase();
    if (vCity.includes(targetArea) || vArea.includes(targetArea)) return true;
  }

  // 4. If target is Bhilai / 490023 and vendor is in Bhilai or Durg or Raipur
  if (targetPin.startsWith('490') || targetCity.includes('bhilai')) {
    if (vCity.includes('bhilai') || vCity.includes('durg') || vCity.includes('raipur')) {
      return true;
    }
  }

  return false;
}

