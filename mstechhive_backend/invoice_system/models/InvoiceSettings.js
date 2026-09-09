import mongoose from 'mongoose';

const invoiceSettingsSchema = new mongoose.Schema(
  {
    defaultSellerDetails: {
      categoryName: { type: String, default: '' },
      companyName: { type: String, default: 'MS TECH HIVE Pvt. Limited Company' },
      tagline: { type: String, default: 'Automated Work and Accelerate Growth' },
      address: { type: String, default: '' },
      email: { type: String, default: 'mahe@mstechhive.com' },
      phone: { type: String, default: '' },
      gstNo: { type: String, default: '' },
      logoUrl: { type: String, default: '' },
      secondaryLogoUrl: { type: String, default: '' },
      signatureUrl: { type: String, default: '' },
      sealUrl: { type: String, default: '' },
      invoicePrefix: { type: String, default: 'INV-' },
      brandTitle: { type: String, default: 'Software Solutions' },
    },
    defaultBankDetails: {
      bankName: { type: String, default: '' },
      accountNo: { type: String, default: '' },
      ifscCode: { type: String, default: '' },
      accountHolder: { type: String, default: '' },
    },
    defaultUpiDetails: {
      upiId: { type: String, default: '' },
      qrCodeUrl: { type: String, default: '' },
    },
    defaultNotes: [{ type: String }],
    defaultTermsAndConditions: [{ type: String }],
  },
  { timestamps: true }
);

const InvoiceSettings = mongoose.model('InvoiceSettings', invoiceSettingsSchema);
export default InvoiceSettings;
