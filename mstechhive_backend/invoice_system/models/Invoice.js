import mongoose from 'mongoose';

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNo: { type: String, required: true },
    invoiceDate: { type: Date, required: true },
    invoiceTime: { type: String, required: true },
    gstType: { type: String, default: 'INTRA-STATE' },
    category: { type: String },
    subCategory: { type: String },
    clientNameLabel: { type: String, default: 'Client Name' },
    
    sellerDetails: {
      categoryName: { type: String },
      companyName: { type: String },
      tagline: { type: String },
      address: { type: String },
      email: { type: String },
      phone: { type: String },
      gstNo: { type: String },
      logoUrl: { type: String },
      secondaryLogoUrl: { type: String },
      signatureUrl: { type: String },
      sealUrl: { type: String },
      invoicePrefix: { type: String },
      brandTitle: { type: String },
    },
    
    buyerDetails: {
      hospitalName: { type: String },
      contactPerson: { type: String },
      address: { type: String },
      phone: { type: String },
      email: { type: String },
      gstNo: { type: String },
      state: { type: String },
    },

    items: [
      {
        sNo: { type: Number },
        description: { type: String },
        duration: { type: Number },
        durationUnit: { type: String },
        unitPrice: { type: Number },
        discount: { type: Number, default: 0 },
        gstRate: { type: Number, default: 0 },
        amount: { type: Number },
      }
    ],

    subtotal: { type: Number, required: true },
    cgst: { type: Number, default: 0 },
    sgst: { type: Number, default: 0 },
    igst: { type: Number, default: 0 },
    grandTotal: { type: Number, required: true },
    amountInWords: { type: String },

    paymentMode: { type: String },
    paymentStrategy: { type: String, default: 'SINGLE' },
    amountPaid: { type: Number, default: 0 },
    amountRemaining: { type: Number, default: 0 },
    
    installments: [
      {
        amount: { type: Number },
        dueDate: { type: Date },
        status: { type: String, enum: ['PENDING', 'PAID'], default: 'PENDING' }
      }
    ],

    bankDetailsSnapshot: {
      bankName: { type: String },
      accountNo: { type: String },
      ifscCode: { type: String },
      accountHolder: { type: String },
    },
    
    upiDetailsSnapshot: {
      upiId: { type: String },
      qrCodeUrl: { type: String },
    },

    termsAndConditions: [{ type: String }],
    notes: [{ type: String }],

    templateSnapshot: {
      name: { type: String },
      code: { type: String },
      primaryColor: { type: String },
      secondaryColor: { type: String },
      fontFamily: { type: String },
      headerLayout: { type: String },
    },

    status: { type: String, enum: ['DRAFT', 'PENDING', 'PAID', 'OVERDUE', 'CANCELLED'], default: 'DRAFT' },
    attachments: [{ type: String }],
    selectedPortals: [{ type: String }],
    createdByUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

const Invoice = mongoose.model('Invoice', invoiceSchema);
export default Invoice;
