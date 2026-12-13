-- T4G News — Additional Major Indian Districts (Jaunpur, etc.) & Clean Defaults (Migration 0008)
PRAGMA foreign_keys = ON;

INSERT OR IGNORE INTO cities (state_id, slug, name_en, name_hi, is_capital) VALUES
  ((SELECT id FROM states WHERE slug='uttar-pradesh'), 'jaunpur', 'Jaunpur', 'जौनपुर', 0),
  ((SELECT id FROM states WHERE slug='uttar-pradesh'), 'azamgarh', 'Azamgarh', 'आजमगढ़', 0),
  ((SELECT id FROM states WHERE slug='uttar-pradesh'), 'bareilly', 'Bareilly', 'बरेली', 0),
  ((SELECT id FROM states WHERE slug='uttar-pradesh'), 'aligarh', 'Aligarh', 'अलीगढ़', 0),
  ((SELECT id FROM states WHERE slug='uttar-pradesh'), 'mathura', 'Mathura', 'मथुरा', 0),
  ((SELECT id FROM states WHERE slug='uttar-pradesh'), 'jhansi', 'Jhansi', 'झांसी', 0),
  ((SELECT id FROM states WHERE slug='uttar-pradesh'), 'moradabad', 'Moradabad', 'मुरादाबाद', 0),
  ((SELECT id FROM states WHERE slug='uttar-pradesh'), 'saharanpur', 'Saharanpur', 'सहारनपुर', 0),
  ((SELECT id FROM states WHERE slug='uttar-pradesh'), 'sultanpur', 'Sultanpur', 'सुल्तानपुर', 0),
  ((SELECT id FROM states WHERE slug='bihar'), 'begusarai', 'Begusarai', 'बेगूसराय', 0),
  ((SELECT id FROM states WHERE slug='bihar'), 'motihari', 'Motihari', 'मोतिहारी', 0),
  ((SELECT id FROM states WHERE slug='bihar'), 'chapra', 'Chapra', 'छपरा', 0),
  ((SELECT id FROM states WHERE slug='madhya-pradesh'), 'sagar', 'Sagar', 'सागर', 0),
  ((SELECT id FROM states WHERE slug='madhya-pradesh'), 'satna', 'Satna', 'सतना', 0),
  ((SELECT id FROM states WHERE slug='maharashtra'), 'solapur', 'Solapur', 'सोलापुर', 0),
  ((SELECT id FROM states WHERE slug='maharashtra'), 'amravati', 'Amravati', 'अमरावती', 0),
  ((SELECT id FROM states WHERE slug='rajasthan'), 'alwar', 'Alwar', 'अलवर', 0),
  ((SELECT id FROM states WHERE slug='rajasthan'), 'sikar', 'Sikar', 'सीकर', 0);
