import Settings from '../models/Settings.js';

export const getCompanyDetails = async (req, res) => {
  try {
    let details = await Settings.findOne({ key: 'companyDetails' });
    if (!details) {
      return res.status(200).json({ success: true, data: {} });
    }
    res.status(200).json({ success: true, data: details.value });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const updateCompanyDetails = async (req, res) => {
  try {
    const { 
      doorNumber, landmark, street, city, district, state, pincode, maxDistance,
      companyPhone, companyEmail, companyLogo, companyStamp,
      salaryCycleStartDate, salaryCycleEndDate
    } = req.body;
    let latitude = req.body.latitude;
    let longitude = req.body.longitude;

    const addressString = [doorNumber, street, city, state, pincode].filter(Boolean).join(', ');
    
    // Geocoding is now explicitly handled by the frontend via the /geocode endpoint
    // and passed in through req.body.latitude and req.body.longitude

    const value = { 
      doorNumber: doorNumber || '', 
      landmark: landmark || '', 
      street: street || '', 
      city: city || '', 
      district: district || '', 
      state: state || '', 
      pincode: pincode || '', 
      latitude: latitude || 0, 
      longitude: longitude || 0, 
      maxDistance: maxDistance || 100,
      companyPhone: companyPhone || '',
      companyEmail: companyEmail || '',
      companyLogo: companyLogo || '',
      companyStamp: companyStamp || '',
      salaryCycleStartDate: salaryCycleStartDate || '',
      salaryCycleEndDate: salaryCycleEndDate || ''
    };

    const settings = await Settings.findOneAndUpdate(
      { key: 'companyDetails' },
      { key: 'companyDetails', value, description: 'Company Address and Geofencing Settings' },
      { new: true, upsert: true }
    );

    res.status(200).json({ success: true, data: settings.value });
  } catch (error) {
    console.error('Error updating company details:', error);
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

import http from 'http';

export const geocodeAddress = async (req, res) => {
  try {
    const { address } = req.body;
    if (!address || !process.env.MAPQUEST_API_KEY) {
      return res.status(400).json({ success: false, error: 'Missing address or API key (restart backend if just added)' });
    }

    const url = `http://www.mapquestapi.com/geocoding/v1/address?key=${process.env.MAPQUEST_API_KEY}&location=${encodeURIComponent(address)}`;
    
    http.get(url, (response) => {
      let data = '';
      response.on('data', (chunk) => data += chunk);
      response.on('end', () => {
        try {
          const mqData = JSON.parse(data);
          if (mqData.results && mqData.results.length > 0 && mqData.results[0].locations.length > 0) {
            const location = mqData.results[0].locations[0].latLng;
            return res.status(200).json({ success: true, data: location });
          }
          res.status(404).json({ success: false, error: 'No coordinates found' });
        } catch (e) {
          res.status(500).json({ success: false, error: 'Failed to parse MapQuest response' });
        }
      });
    }).on('error', (e) => {
      console.error('Error fetching MapQuest:', e);
      res.status(500).json({ success: false, error: 'Geocoding request failed' });
    });

  } catch (error) {
    console.error('Error in geocoding:', error);
    res.status(500).json({ success: false, error: 'Geocoding failed' });
  }
};
