'use client';

import React from 'react';
import Image from 'next/image';

interface InvoiceTemplateProps {
  invoice: any;
}

export default function InvoiceTemplate({ invoice }: InvoiceTemplateProps) {
  return (
    <div
      style={{
        fontFamily: "'Segoe UI', Arial, sans-serif",
        color: '#1a1a2e',
        background: '#fff',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* ── Decorative corner accents ── */}
      <div style={{
        position: 'absolute', top: 0, left: 0, width: 80, height: 80,
        background: 'linear-gradient(135deg, #1e3a8a 50%, transparent 50%)',
        opacity: 0.12,
      }} />
      <div style={{
        position: 'absolute', top: 0, right: 0, width: 80, height: 80,
        background: 'linear-gradient(225deg, #1e3a8a 50%, transparent 50%)',
        opacity: 0.12,
      }} />
      <div style={{
        position: 'absolute', bottom: 0, left: 0, width: 60, height: 60,
        background: 'linear-gradient(45deg, #1e3a8a 50%, transparent 50%)',
        opacity: 0.08,
      }} />
      <div style={{
        position: 'absolute', bottom: 0, right: 0, width: 60, height: 60,
        background: 'linear-gradient(315deg, #1e3a8a 50%, transparent 50%)',
        opacity: 0.08,
      }} />

      <div style={{ padding: '36px 40px', fontSize: 12.5, lineHeight: 1.55 }}>

        {/* ══════════════ HEADER ══════════════ */}
        <div style={{
          border: '2px solid #1e3a8a',
          borderRadius: 8,
          marginBottom: 18,
          overflow: 'hidden',
          background: 'linear-gradient(135deg, #f0f4ff 0%, #ffffff 60%, #e8f0fe 100%)',
          position: 'relative',
        }}>
          <div style={{ height: 5, background: 'linear-gradient(90deg, #1e3a8a, #3b82f6, #1e3a8a)' }} />
          <div style={{ padding: '20px 24px', textAlign: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
              {invoice.sellerDetails?.logoUrl && (
                <Image
                  src={invoice.sellerDetails.logoUrl}
                  alt="Logo"
                  width={72}
                  height={72}
                  crossOrigin="anonymous"
                  style={{ objectFit: 'contain', borderRadius: 8 }}
                />
              )}
              <div style={{ textAlign: invoice.sellerDetails?.logoUrl ? 'left' : 'center' }}>
                <div style={{
                  fontSize: 20, fontWeight: 800, color: '#1e3a8a',
                  letterSpacing: 1.5, textTransform: 'uppercase', lineHeight: 1.2,
                }}>
                  {invoice.sellerDetails?.companyName || 'COMPANY NAME'}
                </div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#374151', marginTop: 4 }}>
                  {invoice.sellerDetails?.tagline || 'Your Tagline'}
                </div>
                <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>
                  {invoice.sellerDetails?.brandTitle || 'Software Solutions'}
                </div>
              </div>
            </div>
          </div>
          <div style={{ height: 3, background: 'linear-gradient(90deg, transparent, #3b82f6, transparent)' }} />
        </div>

        {/* ══════════════ TAX INVOICE BAR ══════════════ */}
        <div style={{
          display: 'flex',
          borderRadius: 8,
          overflow: 'hidden',
          marginBottom: 14,
          border: '1.5px solid #1e3a8a',
          boxShadow: '0 4px 12px rgba(30,58,138,0.15)',
        }}>
          <div style={{
            width: '50%',
            background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            position: 'relative',
            overflow: 'hidden',
          }}>
            <div style={{
              position: 'absolute', inset: 0,
              backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.1) 1px, transparent 1px)',
              backgroundSize: '12px 12px',
            }} />
            <div style={{ position: 'relative' }}>
              <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: 4, textTransform: 'uppercase' }}>
                TAX INVOICE
              </div>
              <div style={{ height: 2, background: 'rgba(255,255,255,0.4)', marginTop: 4, borderRadius: 2 }} />
            </div>
          </div>
          <div style={{
            width: '50%',
            background: '#f8faff',
            padding: '12px 18px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: 5,
          }}>
            {[
              { label: 'Invoice Date', value: new Date(invoice.invoiceDate).toLocaleDateString('en-GB') },
              { label: 'Invoice Time', value: invoice.invoiceTime },
              { label: 'Invoice No', value: invoice.invoiceNo },
            ].map(({ label, value }) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: '#6b7280', fontSize: 11.5 }}>{label}:</span>
                <span style={{ fontWeight: 700, color: '#1e3a8a', fontSize: 12 }}>{value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ══════════════ GST TYPE ══════════════ */}
        <div style={{
          border: '1.5px solid #fca5a5',
          background: 'linear-gradient(90deg, #fff5f5, #fff)',
          color: '#dc2626',
          fontWeight: 700,
          padding: '9px 16px',
          textAlign: 'center',
          marginBottom: 14,
          borderRadius: 6,
          fontSize: 12,
          letterSpacing: 0.3,
        }}>
          GST Type: {invoice.gstType || 'GST Type'}
        </div>

        {/* ══════════════ SELLER / BUYER ══════════════ */}
        <div style={{
          display: 'flex',
          border: '1.5px solid #dde3f0',
          borderRadius: 8,
          marginBottom: 18,
          overflow: 'hidden',
          background: 'linear-gradient(135deg, #f8faff 0%, #ffffff 100%)',
        }}>
          <div style={{ width: '50%', padding: '16px', borderRight: '1.5px solid #dde3f0' }}>
            <div style={{
              fontSize: 10, fontWeight: 800, color: '#fff',
              background: 'linear-gradient(90deg, #1e3a8a, #3b82f6)',
              padding: '4px 10px', borderRadius: 4, display: 'inline-block',
              letterSpacing: 1, marginBottom: 10, textTransform: 'uppercase',
            }}>
              Sold By (Seller)
            </div>
            <div style={{ fontWeight: 700, fontSize: 13, color: '#1e3a8a', marginBottom: 4 }}>
              {invoice.sellerDetails?.companyName}
            </div>
            <div style={{ color: '#6b7280', marginBottom: 8, lineHeight: 1.6, fontSize: 11.5, whiteSpace: 'pre-line' }}>
              {invoice.sellerDetails?.address}
            </div>
            <div style={{ fontSize: 11.5, marginBottom: 3 }}>
              <span style={{ fontWeight: 600, color: '#374151' }}>Email: </span>
              <span style={{ color: '#2563eb' }}>{invoice.sellerDetails?.email}</span>
            </div>
            <div style={{ fontSize: 11.5 }}>
              <span style={{ fontWeight: 600, color: '#374151' }}>Phone: </span>
              {invoice.sellerDetails?.phone}
            </div>
          </div>
          <div style={{ width: '50%', padding: '16px' }}>
            <div style={{
              fontSize: 10, fontWeight: 800, color: '#fff',
              background: 'linear-gradient(90deg, #0f766e, #14b8a6)',
              padding: '4px 10px', borderRadius: 4, display: 'inline-block',
              letterSpacing: 1, marginBottom: 10, textTransform: 'uppercase',
            }}>
              Bill To (Buyer)
            </div>
            <div style={{ fontWeight: 700, fontSize: 13, color: '#1e3a8a', marginBottom: 4 }}>
              {invoice.buyerDetails?.hospitalName || '-'}
            </div>
            <div style={{ fontSize: 11.5, marginBottom: 3 }}>
              <span style={{ fontWeight: 600, color: '#374151' }}>Contact: </span>
              {invoice.buyerDetails?.contactPerson || '-'}
            </div>
            <div style={{ color: '#6b7280', marginBottom: 6, lineHeight: 1.6, fontSize: 11.5, whiteSpace: 'pre-line' }}>
              <span style={{ fontWeight: 600, color: '#374151' }}>Address: </span>
              {invoice.buyerDetails?.address || '-'}
            </div>
            <div style={{ fontSize: 11.5, marginBottom: 3 }}>
              <span style={{ fontWeight: 600, color: '#374151' }}>Phone: </span>
              {invoice.buyerDetails?.phone || '-'}
            </div>
            <div style={{ fontSize: 11.5, marginBottom: 3 }}>
              <span style={{ fontWeight: 600, color: '#374151' }}>Email: </span>
              <span style={{ color: '#2563eb' }}>{invoice.buyerDetails?.email || '-'}</span>
            </div>
            <div style={{ fontSize: 11.5 }}>
              <span style={{ fontWeight: 600, color: '#374151' }}>GSTIN: </span>
              <span style={{ fontFamily: 'monospace', letterSpacing: 0.5 }}>{invoice.buyerDetails?.gstNo || '-'}</span>
            </div>
          </div>
        </div>

        {/* ══════════════ ITEMS TABLE ══════════════ */}
        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 16, fontSize: 12 }}>
          <thead>
            <tr>
              {['S.No', 'Description of Services / Product', 'Duration', 'Unit Price (Rs.)', 'Discount (Rs.)', 'Amount (Rs.)'].map((h, i) => (
                <th key={i} style={{
                  padding: '10px 12px',
                  background: 'linear-gradient(135deg, #1e3a8a, #1d4ed8)',
                  color: '#fff',
                  fontWeight: 700,
                  textAlign: i === 0 || i >= 2 ? 'center' : 'left',
                  borderRight: i < 5 ? '1px solid rgba(255,255,255,0.2)' : 'none',
                  letterSpacing: 0.3,
                  fontSize: 11,
                }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {invoice.items?.map((item: any, i: number) => (
              <tr key={i} style={{
                background: i % 2 === 0 ? '#ffffff' : '#f8faff',
                borderBottom: '1px solid #e5e7f0',
              }}>
                <td style={{ padding: '10px 12px', textAlign: 'center', color: '#6b7280', fontWeight: 600, borderRight: '1px solid #e5e7f0' }}>{item.sNo}</td>
                <td style={{ padding: '10px 12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.3, borderRight: '1px solid #e5e7f0' }}>{item.description}</td>
                <td style={{ padding: '10px 12px', textAlign: 'center', borderRight: '1px solid #e5e7f0' }}>{item.duration} {item.durationUnit}</td>
                <td style={{ padding: '10px 12px', textAlign: 'center', borderRight: '1px solid #e5e7f0' }}>{item.unitPrice?.toLocaleString('en-IN')}</td>
                <td style={{ padding: '10px 12px', textAlign: 'center', color: '#dc2626', borderRight: '1px solid #e5e7f0' }}>{item.discount?.toLocaleString('en-IN')}</td>
                <td style={{ padding: '10px 12px', textAlign: 'center', fontWeight: 800, color: '#1e3a8a', fontSize: 13 }}>{item.amount?.toLocaleString('en-IN')}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* ══════════════ TERMS ══════════════ */}
        {invoice.termsAndConditions?.length > 0 && (
          <div style={{
            margin: '0 0 14px',
            padding: '10px 16px',
            borderLeft: '4px solid #3b82f6',
            background: 'linear-gradient(90deg, #eff6ff, #fff)',
            borderRadius: '0 6px 6px 0',
            fontStyle: 'italic',
            fontSize: 11.5,
            color: '#374151',
            fontWeight: 600,
          }}>
            &ldquo;{invoice.termsAndConditions[0]}&rdquo;
          </div>
        )}

        {/* ══════════════ TOTALS ══════════════ */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
          <div style={{ width: 420, borderRadius: 8, overflow: 'hidden', border: '1.5px solid #dde3f0', boxShadow: '0 4px 14px rgba(30,58,138,0.1)' }}>
            <div style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '10px 16px', background: '#f8faff',
              borderBottom: '1px solid #dde3f0',
            }}>
              <span style={{ color: '#6b7280', fontSize: 12 }}>Subtotal / Taxable Amount:</span>
              <span style={{ fontWeight: 700, color: '#1a1a2e' }}>
                Rs.{invoice.subtotal?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '14px 16px',
              background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)',
              color: '#fff',
              position: 'relative', overflow: 'hidden',
            }}>
              <div style={{
                position: 'absolute', inset: 0,
                backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.08) 1px, transparent 1px)',
                backgroundSize: '10px 10px',
              }} />
              <span style={{ fontWeight: 700, fontSize: 13, position: 'relative' }}>TOTAL AMOUNT DUE (Rs.):</span>
              <span style={{ fontWeight: 900, fontSize: 16, position: 'relative' }}>
                Rs.{invoice.grandTotal?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>

        {/* Amount in words */}
        <div style={{
          fontWeight: 700,
          marginBottom: 18,
          paddingBottom: 18,
          borderBottom: '2px dashed #cbd5e1',
          fontSize: 12,
          color: '#374151',
        }}>
          <span style={{ color: '#6b7280', fontWeight: 600 }}>Amount in Words: </span>
          {invoice.amountInWords}
        </div>

        {/* ══════════════ NOTES ══════════════ */}
        {invoice.notes?.length > 0 && (
          <div style={{
            background: 'linear-gradient(135deg, #f0f9ff 0%, #f8faff 100%)',
            padding: '14px 18px',
            borderRadius: 8,
            border: '1.5px solid #bfdbfe',
            marginBottom: 20,
          }}>
            <div style={{ fontWeight: 800, color: '#1e3a8a', marginBottom: 8, fontSize: 11, letterSpacing: 1, textTransform: 'uppercase' }}>
              NOTES:
            </div>
            <ol style={{ paddingLeft: 18, margin: 0 }}>
              {invoice.notes.map((note: string, i: number) => (
                <li key={i} style={{ color: '#374151', marginBottom: 5, fontSize: 11.5, lineHeight: 1.6 }}>
                  {note}
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* ══════════════ PAYMENT DETAILS HEADER ══════════════ */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <div style={{ height: 2, flex: 1, background: 'linear-gradient(90deg, #1e3a8a, transparent)' }} />
          <div style={{ fontWeight: 800, color: '#1e3a8a', fontSize: 11, letterSpacing: 1.5, textTransform: 'uppercase' }}>
            Payment Details
          </div>
          <div style={{ height: 2, flex: 1, background: 'linear-gradient(270deg, #1e3a8a, transparent)' }} />
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 20, fontSize: 12 }}>
          <thead>
            <tr>
              <th style={{
                padding: '10px 14px',
                background: 'linear-gradient(135deg, #1e3a8a, #1d4ed8)',
                color: '#fff', fontWeight: 700, textAlign: 'left', width: '32%',
                borderRight: '1px solid rgba(255,255,255,0.2)', fontSize: 11,
              }}>Payment Mode</th>
              <th style={{
                padding: '10px 14px',
                background: 'linear-gradient(135deg, #1e3a8a, #1d4ed8)',
                color: '#fff', fontWeight: 700, textAlign: 'left', fontSize: 11,
              }}>Bank &amp; Account Details</th>
            </tr>
          </thead>
          <tbody>
            <tr style={{ background: '#ffffff', borderBottom: '1px solid #e5e7f0' }}>
              <td style={{
                padding: '12px 14px', fontWeight: 700, textAlign: 'center',
                borderRight: '1px solid #e5e7f0', color: '#1e3a8a',
              }}>
                Bank Transfer
              </td>
              <td style={{ padding: '12px 14px', lineHeight: 1.7 }}>
                {[
                  { k: 'Bank Name', v: invoice.bankDetailsSnapshot?.bankName },
                  { k: 'Account No.', v: invoice.bankDetailsSnapshot?.accountNo },
                  { k: 'IFSC Code', v: invoice.bankDetailsSnapshot?.ifscCode },
                  { k: 'Account Holder', v: invoice.bankDetailsSnapshot?.accountHolder },
                ].map(({ k, v }) => (
                  <div key={k} style={{ fontSize: 11.5 }}>
                    <span style={{ fontWeight: 700, color: '#374151' }}>{k}: </span>
                    <span>{v}</span>
                  </div>
                ))}
              </td>
            </tr>
            <tr style={{ background: '#f8faff' }}>
              <td style={{
                padding: '12px 14px', fontWeight: 700, textAlign: 'center',
                borderRight: '1px solid #e5e7f0', color: '#0f766e',
              }}>
                UPI / Digital Payment
              </td>
              <td style={{ padding: '12px 14px' }}>
                <div style={{ fontSize: 11.5 }}>
                  <span style={{ fontWeight: 700, color: '#374151' }}>UPI ID: </span>
                  <span style={{ color: '#0f766e', fontWeight: 600 }}>{invoice.upiDetailsSnapshot?.upiId}</span>
                </div>
                <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 4 }}>
                  Other Digital Wallets (Google Pay, PhonePe, etc.)
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        {/* ══════════════ SIGNATURES ══════════════ */}
        <div style={{
          display: 'grid', gridTemplateColumns: '1fr 1fr 1fr',
          border: '1.5px solid #dde3f0', borderRadius: 8,
          overflow: 'hidden', marginBottom: 20,
          minHeight: 140,
        }}>
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            justifyContent: 'flex-end', padding: '12px 16px',
            borderRight: '1.5px solid #dde3f0', textAlign: 'center',
            background: 'linear-gradient(180deg, #f8faff 0%, #ffffff 100%)',
          }}>
            {invoice.sellerDetails?.signatureUrl && (
              <Image
                src={invoice.sellerDetails.signatureUrl}
                alt="Signature"
                width={120} height={48}
                crossOrigin="anonymous"
                style={{ objectFit: 'contain', marginBottom: 8, opacity: 0.9 }}
              />
            )}
            <div style={{ fontWeight: 700, color: '#1a1a2e', fontSize: 12 }}>Authorized Signatory</div>
            <div style={{ color: '#3b82f6', fontSize: 11, marginTop: 2 }}>
              ({invoice.sellerDetails?.companyName})
            </div>
          </div>
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            justifyContent: 'flex-end', padding: '12px 16px',
            borderRight: '1.5px solid #dde3f0', textAlign: 'center',
            background: 'linear-gradient(180deg, #f8faff 0%, #ffffff 100%)',
          }}>
            {invoice.sellerDetails?.sealUrl && (
              <Image
                src={invoice.sellerDetails.sealUrl}
                alt="Seal"
                width={80} height={80}
                crossOrigin="anonymous"
                style={{ objectFit: 'contain', marginBottom: 8, mixBlendMode: 'multiply', opacity: 0.85 }}
              />
            )}
            <div style={{ fontWeight: 700, color: '#6b7280', fontSize: 12 }}>Company Seal</div>
          </div>
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            justifyContent: 'flex-end', padding: '12px 16px',
            textAlign: 'center',
            background: 'linear-gradient(180deg, #f8faff 0%, #ffffff 100%)',
          }}>
            <div style={{ fontWeight: 700, color: '#1a1a2e', fontSize: 12, marginBottom: 4 }}>For and on behalf of</div>
            <div style={{ color: '#374151', fontWeight: 600, fontSize: 12 }}>
              {invoice.buyerDetails?.hospitalName || invoice.buyerDetails?.contactPerson || '-'}
            </div>
          </div>
        </div>

        {/* ══════════════ FOOTER ══════════════ */}
        <div style={{
          borderTop: '3px solid #1e3a8a',
          paddingTop: 12,
          textAlign: 'center',
          position: 'relative',
        }}>
          <div style={{
            position: 'absolute', top: -2, left: '50%', transform: 'translateX(-50%)',
            width: 60, height: 3,
            background: 'linear-gradient(90deg, #3b82f6, #60a5fa)',
            borderRadius: 2,
          }} />
          <div style={{ fontSize: 10.5, color: '#1e3a8a', fontWeight: 700, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 4 }}>
            {invoice.sellerDetails?.companyName}
            {invoice.sellerDetails?.tagline ? ` | ${invoice.sellerDetails.tagline}` : ''}
            {invoice.sellerDetails?.address ? ` | ${invoice.sellerDetails.address}` : ''}
          </div>
          <div style={{ fontSize: 10, color: '#6b7280' }}>
            {'\u00A9'} {new Date().getFullYear()} {invoice.sellerDetails?.companyName}. All Rights Reserved.
          </div>
        </div>

      </div>
    </div>
  );
}
