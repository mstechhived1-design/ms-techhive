'use client';

import React, { useState } from 'react';
import type { Employee } from '@/types/employee.types';

// ─── vCard / Save Contact ─────────────────────────────────────────────────────
function generateVCard(emp: Employee): string {
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${emp.firstName} ${emp.lastName}`,
    `N:${emp.lastName};${emp.firstName};;;`,
    emp.position ? `TITLE:${emp.position}` : '',
    emp.department ? `ORG:MS TechHive;${emp.department}` : 'ORG:MS TechHive',
    emp.email ? `EMAIL:${emp.email}` : '',
    emp.phone ? `TEL;TYPE=CELL:${emp.phone}` : '',
    emp.phoneNumber ? `TEL;TYPE=WORK:${emp.phoneNumber}` : '',
    emp.socialLinks?.linkedin ? `URL;TYPE=LinkedIn:${emp.socialLinks.linkedin}` : '',
    emp.correspondenceAddress ? `ADR;TYPE=WORK:;;${emp.correspondenceAddress};;;;` : '',
    emp.permanentAddress ? `ADR;TYPE=HOME:;;${emp.permanentAddress};;;;` : '',
    'END:VCARD',
  ].filter(Boolean);
  return lines.join('\r\n');
}

function downloadVCard(emp: Employee) {
  const vcard = generateVCard(emp);
  const blob = new Blob([vcard], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${emp.firstName}_${emp.lastName}.vcf`;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Real Social Icons (pure inline SVG) ─────────────────────────────────────

function FBIcon() {
  return (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
      <circle cx="24" cy="24" r="24" fill="url(#fbg)" />
      <defs>
        <linearGradient id="fbg" x1="24" y1="0" x2="24" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="#18ACFE" />
          <stop offset="1" stopColor="#0163E0" />
        </linearGradient>
      </defs>
      <path d="M27.5 25.5H31l1.5-6H27.5v-3c0-1.6.6-3 2.5-3H33v-5.3S31.3 8 28.7 8C23.5 8 21 11.3 21 16.5v3h-5v6h5V40h6.5V25.5z" fill="white" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
      <circle cx="24" cy="24" r="24" fill="#000" />
      <path d="M27.1 22.3L35.6 13h-2L26.1 21l-6.4-8H12l8.9 12.3L12 35h2l7.8-8.7 6.3 8.7H36L27.1 22.3zm-2.8 3.1L23.1 24l-7.5-10.4h3.6l5.1 7 1.2 1.6 7.6 10.5h-3.6l-5.2-7.3z" fill="white" />
    </svg>
  );
}

function IGIcon() {
  return (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
      <defs>
        <radialGradient id="igg" cx="30%" cy="107%" r="150%">
          <stop offset="0%" stopColor="#fdf497" />
          <stop offset="5%" stopColor="#fdf497" />
          <stop offset="45%" stopColor="#fd5949" />
          <stop offset="60%" stopColor="#d6249f" />
          <stop offset="90%" stopColor="#285AEB" />
        </radialGradient>
      </defs>
      <rect width="48" height="48" rx="12" fill="url(#igg)" />
      <rect x="13" y="13" width="22" height="22" rx="6" stroke="white" strokeWidth="2.2" fill="none" />
      <circle cx="24" cy="24" r="6" stroke="white" strokeWidth="2.2" fill="none" />
      <circle cx="31.5" cy="16.5" r="1.5" fill="white" />
    </svg>
  );
}

function WAIcon() {
  return (
    <img
      src="https://img.icons8.com/color/96/whatsapp--v1.png"
      alt="WhatsApp"
      width="48"
      height="48"
      style={{ display: 'block', borderRadius: '50%' }}
    />
  );
}

function MapsIcon() {
  return (
    <img
      src="https://img.icons8.com/color/96/google-maps-new.png"
      alt="Google Maps"
      width="48"
      height="48"
      style={{ display: 'block' }}
    />
  );
}

function LinkedInIcon() {
  return (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
      <circle cx="24" cy="24" r="24" fill="#0A66C2" />
      <path d="M16 20h4v12h-4V20zm2-6a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zm6 6h3.8v1.6c.5-1 1.8-2 3.7-2C35 19.6 36 21.3 36 24.5V32h-4v-7c0-1.6-.3-2.8-1.8-2.8-1.6 0-2.2 1.1-2.2 2.8V32h-4V20z" fill="white" />
    </svg>
  );
}

function GithubIcon() {
  return (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
      <circle cx="24" cy="24" r="24" fill="#24292E" />
      <path d="M24 11a13 13 0 0 0-4.1 25.3c.6.1.8-.3.8-.6v-2c-3.6.8-4.4-1.7-4.4-1.7a3.4 3.4 0 0 0-1.4-1.9c-1.2-.8.1-.8.1-.8a2.7 2.7 0 0 1 2 1.3 2.7 2.7 0 0 0 3.7 1.1 2.7 2.7 0 0 1 .8-1.7c-2.9-.3-5.9-1.4-5.9-6.4a5 5 0 0 1 1.3-3.5A4.6 4.6 0 0 1 17 18s1.1-.3 3.5 1.3a12 12 0 0 1 6.4 0c2.4-1.6 3.5-1.3 3.5-1.3a4.6 4.6 0 0 1 .1 3.3 5 5 0 0 1 1.3 3.5c0 5-3 6.1-5.9 6.4.5.4.9 1.2.9 2.5v3.7c0 .3.2.7.8.6A13 13 0 0 0 24 11z" fill="white" />
    </svg>
  );
}

function PortfolioIcon() {
  return (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
      <circle cx="24" cy="24" r="24" fill="#F59E0B" />
      <path d="M32 18H28v-2a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2H16c-1.1 0-2 .9-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V20a2 2 0 0 0-2-2zm-10-2h4v2h-4v-2zm10 14H16V22h16v8z" fill="white" />
    </svg>
  );
}

function PhoneIcon({ color = '#25D366' }: { color?: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="12" fill={color} />
      <path d="M8.5 4.5C9 5.7 9.5 7 9.1 7.4L7.8 8.7c.8 1.7 2.8 3.7 4.5 4.5l1.3-1.3c.4-.4 1.7.1 2.9.6.1 1.2-.2 2.2-.9 2.9-3.8 3-10.5-3.7-7.5-7.5.7-.7 1.7-1 2.9-.9l-.5.6z" fill="white" />
    </svg>
  );
}

function EmailIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="12" fill="#F9A825" />
      <path d="M4 8l8 5 8-5M4 8h16v8H4z" stroke="white" strokeWidth="1.4" fill="none" />
    </svg>
  );
}

// ─── Utility ──────────────────────────────────────────────────────────────────
function toWaNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

// ─── Props ────────────────────────────────────────────────────────────────────
interface ProfileClientViewProps {
  employee: Employee;
}

// ─── Main Interactive Client Component ───────────────────────────────────────
export default function ProfileClientView({ employee }: ProfileClientViewProps) {
  const [enquireName, setEnquireName] = useState('');
  const [enquirePhone, setEnquirePhone] = useState('');
  const [enquireDesc, setEnquireDesc] = useState('');
  const [enquireSubmitted, setEnquireSubmitted] = useState(false);
  const [enquireLoading, setEnquireLoading] = useState(false);
  const [enquireError, setEnquireError] = useState('');
  const [waNumber, setWaNumber] = useState('');
  const [activePhotoIndex, setActivePhotoIndex] = useState<number | null>(null);

  const fullName = `${employee.firstName} ${employee.lastName}`.toUpperCase();
  const profileImg = employee.profileImage || '/images/hero-character.png';
  const galleryImages = employee.galleryImages || [];
  const sl = employee.socialLinks || {};

  const handleEnquireSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (enquireName.trim().length === 0 || enquirePhone.length !== 10 || enquireDesc.trim().length === 0) {
      return;
    }
    setEnquireLoading(true);
    setEnquireError('');
    try {
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001';
      const res = await fetch(`${backendUrl}/api/employees/profile/${employee.empId}/enquire`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: enquireName,
          phone: enquirePhone,
          description: enquireDesc,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setEnquireSubmitted(true);
      } else {
        setEnquireError(data.error || 'Failed to submit enquiry. Please try again.');
      }
    } catch (err) {
      setEnquireError('Something went wrong. Please try again.');
    } finally {
      setEnquireLoading(false);
    }
  };

  const handleWAShare = () => {
    if (!waNumber.trim()) return;
    const profileUrl = typeof window !== 'undefined' ? window.location.href : '';
    const text = encodeURIComponent(`Hi! Check out ${employee.firstName} ${employee.lastName}'s digital card: ${profileUrl}`);
    window.open(`https://wa.me/${toWaNumber(waNumber)}?text=${text}`, '_blank');
  };

  return (
    <>
      {/* ─── Force light background — remove any dark theme bleed ─── */}
      <style>{`
        html, body, #__next, main {
          background: #f0f2f5 !important;
          margin: 0;
          padding: 0;
        }
        @keyframes spin { to { transform: rotate(360deg); } }

        .dvc {
          font-family: 'Segoe UI', Roboto, Arial, sans-serif;
          background: #f0f2f5;
          min-height: 100vh;
          padding: 16px 0 32px;
        }
        .dvc-card {
          background: #fff;
          border-radius: 18px;
          box-shadow: 0 2px 14px rgba(0,0,0,0.09);
          margin: 12px 14px;
          overflow: hidden;
        }
        .dvc-title {
          color: #e53e3e;
          font-size: 1.1rem;
          font-weight: 800;
          text-align: center;
          padding: 16px 20px 10px;
          border-bottom: 1px solid #fce8e8;
          letter-spacing: 0.4px;
        }
        .dvc-body { padding: 14px 18px; }
        .dvc-row {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 11px 0;
          border-bottom: 1px solid #f5f5f5;
        }
        .dvc-row:last-child { border-bottom: none; }
        .dvc-icon {
          width: 42px;
          height: 42px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .dvc-label {
          font-size: 0.73rem;
          color: #999;
          margin-bottom: 2px;
          font-weight: 500;
        }
        .dvc-value {
          font-size: 0.94rem;
          font-weight: 700;
          color: #1a1a1a;
          word-break: break-all;
        }
        .dvc-save {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          width: calc(100% - 36px);
          margin: 14px 18px 18px;
          padding: 15px;
          border-radius: 50px;
          background: linear-gradient(90deg, #c025d3, #f06292, #ff6b9d);
          color: #fff;
          font-size: 1rem;
          font-weight: 800;
          border: none;
          cursor: pointer;
          box-shadow: 0 4px 16px rgba(192,37,211,0.3);
          letter-spacing: 0.3px;
        }
        .dvc-save:active { opacity: 0.88; }
        .dvc-social-row {
          display: flex;
          gap: 16px;
          justify-content: center;
          flex-wrap: wrap;
          padding: 18px 20px;
          border-top: 1px solid #f5f5f5;
        }
        .dvc-social-link {
          display: block;
          line-height: 0;
          cursor: pointer;
          transition: transform 0.18s;
        }
        .dvc-social-link:hover { transform: scale(1.1); }
        .dvc-gallery {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
          padding: 12px 14px 16px;
        }
        .dvc-gallery img {
          width: 100%;
          aspect-ratio: 1;
          object-fit: cover;
          border-radius: 10px;
        }
        .dvc-field {
          width: 100%;
          box-sizing: border-box;
          border: 1.5px solid #ddd;
          border-radius: 8px;
          padding: 13px 14px;
          font-size: 0.9rem;
          margin-bottom: 10px;
          outline: none;
          font-family: inherit;
          background: #fafafa;
          color: #222;
          transition: border-color 0.2s;
        }
        .dvc-field:focus { border-color: #6d9ef5; background: #fff; }
        .dvc-field::placeholder { color: #bbb; }
        .dvc-submit {
          display: block;
          margin: 6px auto 0;
          padding: 13px 40px;
          background: #6d9ef5;
          color: #fff;
          border: none;
          border-radius: 50px;
          font-size: 0.95rem;
          font-weight: 700;
          cursor: pointer;
          font-family: inherit;
        }
        .dvc-submit:active { background: #4a82f0; }
        .dvc-wa-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          width: 100%;
          box-sizing: border-box;
          padding: 15px;
          border-radius: 10px;
          background: linear-gradient(90deg, #25D366, #128C7E);
          color: #fff;
          font-size: 1rem;
          font-weight: 800;
          border: none;
          cursor: pointer;
          margin-top: 10px;
          font-family: inherit;
        }
        .dvc-wa-btn:active { opacity: 0.9; }
        .dvc-wa-btn:disabled {
          opacity: 0.55;
          cursor: not-allowed;
          background: #a0aec0;
        }
        .dvc-pill {
          background: #fff0f0;
          color: #e53e3e;
          border-radius: 20px;
          padding: 6px 14px;
          font-size: 0.8rem;
          font-weight: 700;
          border: 1px solid #fca5a5;
          display: inline-block;
          margin: 4px;
        }
        .dvc-footer {
          text-align: center;
          padding: 20px 16px;
          color: #aaa;
          font-size: 0.8rem;
          font-family: sans-serif;
        }
        .dvc-footer b { color: #e53e3e; font-weight: 700; }
      `}</style>

      <div className="dvc">

        {/* ── Hero Card ── */}
        <div className="dvc-card">
          {/* Top gradient stripe */}
          <div style={{ background: 'linear-gradient(160deg, #fff5f5 0%, #fce8e8 50%, #fff 100%)', padding: '30px 20px 0', textAlign: 'center' }}>
            {/* Avatar */}
            <div style={{ width: 110, height: 110, borderRadius: '50%', overflow: 'hidden', border: '4px solid #fff', boxShadow: '0 4px 20px rgba(0,0,0,0.14)', margin: '0 auto 14px' }}>
              <img
                src={profileImg}
                alt={`${employee.firstName} ${employee.lastName} — MS TechHive`}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                onError={(e) => { (e.target as HTMLImageElement).src = '/images/hero-character.png'; }}
              />
            </div>
            {/* Name — h1 for SEO */}
            <h1 style={{ color: '#e53e3e', fontSize: '1.25rem', fontWeight: 900, letterSpacing: 1, margin: '0 0 4px', lineHeight: 1.2 }}>
              {fullName}
            </h1>
            {/* Position */}
            {employee.position && (
              <p style={{ color: '#e53e3e', fontWeight: 700, fontSize: '0.85rem', margin: '0 0 3px', textTransform: 'uppercase' }}>
                {employee.position}
              </p>
            )}
            {/* Department */}
            {employee.department && (
              <p style={{ color: '#e53e3e', fontWeight: 700, fontSize: '0.82rem', margin: '0 0 14px', textTransform: 'uppercase' }}>
                {employee.department}
              </p>
            )}
            {/* Bio / Introduction */}
            {employee.bio && (
              <div style={{ padding: '0 24px', margin: '0 auto 16px', maxWidth: '420px' }}>
                <p style={{ color: '#4a5568', fontSize: '0.88rem', lineHeight: 1.6, margin: 0, textAlign: 'center', fontWeight: '500', fontStyle: 'italic' }}>
                  "{employee.bio}"
                </p>
              </div>
            )}
          </div>

          {/* ── Social Icons Row ── */}
          <div className="dvc-social-row">
            {sl.facebook && (
              <a href={sl.facebook} target="_blank" rel="noopener noreferrer" className="dvc-social-link" aria-label="Facebook">
                <FBIcon />
              </a>
            )}
            {sl.twitter && (
              <a href={sl.twitter} target="_blank" rel="noopener noreferrer" className="dvc-social-link" aria-label="X (Twitter)">
                <XIcon />
              </a>
            )}
            {sl.instagram && (
              <a href={sl.instagram} target="_blank" rel="noopener noreferrer" className="dvc-social-link" aria-label="Instagram">
                <IGIcon />
              </a>
            )}
            {employee.correspondenceAddress && (
              <a href={`https://maps.google.com/?q=${encodeURIComponent(employee.correspondenceAddress)}`} target="_blank" rel="noopener noreferrer" className="dvc-social-link" aria-label="Google Maps">
                <MapsIcon />
              </a>
            )}
            {employee.phone && (
              <a href={`https://wa.me/${toWaNumber(employee.phone)}`} target="_blank" rel="noopener noreferrer" className="dvc-social-link" aria-label="WhatsApp">
                <WAIcon />
              </a>
            )}
          </div>

          {/* ── Contact Info Rows ── */}
          <div className="dvc-body" style={{ paddingTop: 0 }}>
            {employee.phone && (
              <div className="dvc-row">
                <a href={`tel:${employee.phone}`} style={{ display: 'flex', alignItems: 'center', gap: 14, textDecoration: 'none', width: '100%' }}>
                  <div className="dvc-icon" style={{ background: '#e8f8ef' }}>
                    <PhoneIcon color="#25D366" />
                  </div>
                  <div>
                    <div className="dvc-label">Mobile</div>
                    <div className="dvc-value">{employee.phone}</div>
                  </div>
                </a>
              </div>
            )}
            {employee.phoneNumber && employee.phoneNumber !== employee.phone && (
              <div className="dvc-row">
                <a href={`tel:${employee.phoneNumber}`} style={{ display: 'flex', alignItems: 'center', gap: 14, textDecoration: 'none', width: '100%' }}>
                  <div className="dvc-icon" style={{ background: '#fff0f0' }}>
                    <PhoneIcon color="#e53e3e" />
                  </div>
                  <div>
                    <div className="dvc-label">Office</div>
                    <div className="dvc-value">{employee.phoneNumber}</div>
                  </div>
                </a>
              </div>
            )}
            {employee.email && (
              <div className="dvc-row">
                <a href={`mailto:${employee.email}`} style={{ display: 'flex', alignItems: 'center', gap: 14, textDecoration: 'none', width: '100%' }}>
                  <div className="dvc-icon" style={{ background: '#fff8e1' }}>
                    <EmailIcon />
                  </div>
                  <div>
                    <div className="dvc-label">Email</div>
                    <div className="dvc-value">{employee.email}</div>
                  </div>
                </a>
              </div>
            )}
            {sl.linkedin && (
              <div className="dvc-row">
                <a href={sl.linkedin} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 14, textDecoration: 'none', width: '100%' }}>
                  <div className="dvc-icon" style={{ background: '#e8f0fe' }}>
                    <LinkedInIcon />
                  </div>
                  <div>
                    <div className="dvc-label">LinkedIn</div>
                    <div className="dvc-value" style={{ color: '#0A66C2' }}>View Profile</div>
                  </div>
                </a>
              </div>
            )}
            {sl.github && (
              <div className="dvc-row">
                <a href={sl.github} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 14, textDecoration: 'none', width: '100%' }}>
                  <div className="dvc-icon" style={{ background: '#f5f5f5' }}>
                    <GithubIcon />
                  </div>
                  <div>
                    <div className="dvc-label">GitHub</div>
                    <div className="dvc-value" style={{ color: '#24292E' }}>View Profile</div>
                  </div>
                </a>
              </div>
            )}
            {sl.portfolio && (
              <div className="dvc-row">
                <a href={sl.portfolio} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 14, textDecoration: 'none', width: '100%' }}>
                  <div className="dvc-icon" style={{ background: '#fef3c7' }}>
                    <PortfolioIcon />
                  </div>
                  <div>
                    <div className="dvc-label">Portfolio</div>
                    <div className="dvc-value" style={{ color: '#D97706' }}>View Profile</div>
                  </div>
                </a>
              </div>
            )}
          </div>

          {/* ── Save Contact Button ── */}
          <button className="dvc-save" onClick={() => downloadVCard(employee)} aria-label="Save Contact as vCard">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="white">
              <path d="M5 20h14v-2H5v2zm7-16L5.33 11h3.84v4h5.66v-4h3.84L12 4z" />
            </svg>
            Save Contact
          </button>
        </div>

        {/* ── About Us ── */}
        {employee.bio && (
          <div className="dvc-card">
            <div className="dvc-title">About</div>
            <div className="dvc-body">
              <p style={{ textAlign: 'justify', color: '#333', lineHeight: 1.75, fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: 0.4, margin: 0 }}>
                {employee.bio}
              </p>
            </div>
          </div>
        )}

        {/* ── Skills ── */}
        {employee.skills && employee.skills.length > 0 && (
          <div className="dvc-card">
            <div className="dvc-title">Skills</div>
            <div className="dvc-body" style={{ display: 'flex', flexWrap: 'wrap', padding: '12px 14px 14px' }}>
              {employee.skills.map((s, i) => <span className="dvc-pill" key={i}>{s}</span>)}
            </div>
          </div>
        )}

        {/* ── Gallery ── */}
        {galleryImages.length > 0 && (
          <div className="dvc-card">
            <div className="dvc-title">Gallery</div>
            <div className="dvc-gallery">
              {galleryImages.map((img, i) => (
                <img
                  key={i}
                  src={img}
                  alt={`${employee.firstName} ${employee.lastName} gallery photo ${i + 1}`}
                  onClick={() => setActivePhotoIndex(i)}
                  style={{ cursor: 'pointer', transition: 'transform 0.2s' }}
                  onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                />
              ))}
            </div>
          </div>
        )}

        {/* ── Payment Details ── */}
        {(employee.bankName || employee.bankAccount) && (
          <div className="dvc-card">
            <div className="dvc-title">Payment Details</div>
            <div className="dvc-body">
              {employee.bankName && (
                <div className="dvc-row">
                  <div className="dvc-icon" style={{ background: '#e8f0fe' }}>
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#4a82f0" strokeWidth="1.5">
                      <path d="M3 9l9-7 9 7v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />
                      <polyline points="9 22 9 12 15 12 15 22" />
                    </svg>
                  </div>
                  <div>
                    <div className="dvc-label">Bank Name</div>
                    <div className="dvc-value">{employee.bankName}</div>
                  </div>
                </div>
              )}
              <div className="dvc-row">
                <div className="dvc-icon" style={{ background: '#f0fff4' }}>
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#38a169" strokeWidth="1.5">
                    <circle cx="12" cy="8" r="4" />
                    <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
                  </svg>
                </div>
                <div>
                  <div className="dvc-label">A/C Name</div>
                  <div className="dvc-value">{employee.firstName} {employee.lastName}</div>
                </div>
              </div>
              {employee.bankAccount && (
                <div className="dvc-row">
                  <div className="dvc-icon" style={{ background: '#fff8e1' }}>
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#d97706" strokeWidth="1.5">
                      <rect x="1" y="4" width="22" height="16" rx="2" />
                      <line x1="1" y1="10" x2="23" y2="10" />
                    </svg>
                  </div>
                  <div>
                    <div className="dvc-label">A/C Number</div>
                    <div className="dvc-value">{employee.bankAccount}</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Reach Us ── */}
        {(employee.correspondenceAddress || employee.permanentAddress) && (
          <div className="dvc-card">
            <div className="dvc-title">Reach Us</div>
            <div className="dvc-body">
              {employee.correspondenceAddress && (
                <div className="dvc-row">
                  <div className="dvc-icon" style={{ background: '#fff0f0' }}>
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="#e53e3e">
                      <path d="M12 2C8.1 2 5 5.1 5 9c0 5.3 7 13 7 13s7-7.7 7-13c0-3.9-3.1-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z" />
                    </svg>
                  </div>
                  <div>
                    <div className="dvc-label">Address</div>
                    <div className="dvc-value" style={{ fontSize: '0.86rem', textTransform: 'uppercase' }}>{employee.correspondenceAddress}</div>
                  </div>
                </div>
              )}
              {employee.permanentAddress && employee.permanentAddress !== employee.correspondenceAddress && (
                <div className="dvc-row">
                  <div className="dvc-icon" style={{ background: '#f0f4ff' }}>
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="#4a82f0">
                      <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" />
                    </svg>
                  </div>
                  <div>
                    <div className="dvc-label">Permanent Address</div>
                    <div className="dvc-value" style={{ fontSize: '0.86rem', textTransform: 'uppercase' }}>{employee.permanentAddress}</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Achievements ── */}
        {employee.achievements && employee.achievements.length > 0 && (
          <div className="dvc-card">
            <div className="dvc-title">Achievements</div>
            <div className="dvc-body">
              {employee.achievements.map((ach, i) => (
                <div key={i} className="dvc-row">
                  <div className="dvc-icon" style={{ background: '#fffbeb', fontSize: 22 }}>🏆</div>
                  <div>
                    <div className="dvc-label">{ach.date ? new Date(ach.date).toLocaleDateString('en-IN') : ''}</div>
                    <div className="dvc-value" style={{ fontSize: '0.88rem' }}>{ach.title}</div>
                    {ach.description && <div style={{ fontSize: '0.77rem', color: '#666', marginTop: 2 }}>{ach.description}</div>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Enquire Form ── */}
        <div className="dvc-card">
          <div className="dvc-title">Enquire Form</div>
          <div className="dvc-body">
            {enquireSubmitted ? (
              <div style={{ textAlign: 'center', padding: '24px 0' }}>
                <div style={{ fontSize: 52, marginBottom: 10 }}>✅</div>
                <p style={{ color: '#38a169', fontWeight: 700, fontSize: '1rem', margin: 0 }}>Thank you! Your enquiry has been submitted.</p>
              </div>
            ) : (
              <form onSubmit={handleEnquireSubmit}>
                {enquireError && (
                  <div style={{ color: '#e53e3e', fontSize: '0.85rem', marginBottom: 12, textAlign: 'center', fontWeight: 'bold' }}>
                    {enquireError}
                  </div>
                )}
                <div>
                  <input
                    className="dvc-field"
                    type="text"
                    placeholder="Name *"
                    required
                    maxLength={50}
                    value={enquireName}
                    onChange={(e) => setEnquireName(e.target.value)}
                    style={{ marginBottom: 4 }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#718096', marginBottom: 12, padding: '0 4px' }}>
                    <span>{enquireName.length > 0 && enquireName.trim().length === 0 ? <span style={{ color: '#e53e3e' }}>Name cannot be only spaces</span> : ''}</span>
                    <span>{50 - enquireName.length} characters left</span>
                  </div>
                </div>

                <div>
                  <input
                    className="dvc-field"
                    type="tel"
                    placeholder="Phone No. *"
                    required
                    value={enquirePhone}
                    onChange={(e) => setEnquirePhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    style={{ marginBottom: 4 }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#718096', marginBottom: 12, padding: '0 4px' }}>
                    <span>
                      {enquirePhone.length > 0 && enquirePhone.length < 10 && (
                        <span style={{ color: '#e53e3e' }}>Phone number must be 10 digits</span>
                      )}
                    </span>
                    <span>{enquirePhone.length} / 10 digits</span>
                  </div>
                </div>

                <div>
                  <textarea
                    className="dvc-field"
                    placeholder="Description *"
                    required
                    rows={4}
                    maxLength={500}
                    value={enquireDesc}
                    onChange={(e) => setEnquireDesc(e.target.value)}
                    style={{ resize: 'vertical', display: 'block', marginBottom: 4 }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#718096', marginBottom: 12, padding: '0 4px' }}>
                    <span></span>
                    <span>{500 - enquireDesc.length} characters left</span>
                  </div>
                </div>

                <button
                  type="submit"
                  className="dvc-submit"
                  disabled={enquireLoading || enquireName.trim().length === 0 || enquirePhone.length !== 10 || enquireDesc.trim().length === 0}
                  style={{
                    opacity: (enquireLoading || enquireName.trim().length === 0 || enquirePhone.length !== 10 || enquireDesc.trim().length === 0) ? 0.55 : 1,
                    cursor: (enquireLoading || enquireName.trim().length === 0 || enquirePhone.length !== 10 || enquireDesc.trim().length === 0) ? 'not-allowed' : 'pointer'
                  }}
                >
                  {enquireLoading ? 'Submitting...' : 'Submit'}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* ── WhatsApp Share ── */}
        <div className="dvc-card">
          <div className="dvc-body">
            <div>
              <input
                className="dvc-field"
                type="tel"
                placeholder="Enter WhatsApp Number"
                value={waNumber}
                onChange={(e) => setWaNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                style={{ marginBottom: 4 }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#718096', marginBottom: 10, padding: '0 4px' }}>
                <span>
                  {waNumber.length > 0 && waNumber.length < 10 && (
                    <span style={{ color: '#e53e3e' }}>WhatsApp number must be 10 digits</span>
                  )}
                </span>
                <span>{waNumber.length} / 10 digits</span>
              </div>
            </div>
            <button
              className="dvc-wa-btn"
              onClick={handleWAShare}
              aria-label="Share via WhatsApp"
              disabled={waNumber.length !== 10}
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="white">
                <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm0 18.16c-1.54 0-3.05-.41-4.36-1.19l-.31-.19-3.22.85.86-3.13-.2-.33a8.17 8.17 0 0 1-1.25-4.27c0-4.54 3.7-8.23 8.24-8.23 4.54 0 8.23 3.69 8.23 8.23s-3.69 8.26-8.23 8.26zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43s.17-.25.25-.41c.08-.17.04-.31-.02-.43s-.56-1.34-.76-1.84c-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.06 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.11-.23-.17-.48-.29z" />
              </svg>
              Share via WhatsApp
            </button>
          </div>
        </div>

        {/* ── Footer ── */}
        <div className="dvc-footer">
          Made with ❤️ by <b>MS TechHive</b>
        </div>
      </div>

      {/* ── Photo Viewer Modal ── */}
      {activePhotoIndex !== null && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.9)',
            backdropFilter: 'blur(8px)',
            zIndex: 9999,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
          onClick={() => setActivePhotoIndex(null)}
        >
          {/* Close button */}
          <button
            onClick={() => setActivePhotoIndex(null)}
            aria-label="Close gallery"
            style={{
              position: 'absolute', top: '20px', right: '20px',
              background: 'rgba(255, 255, 255, 0.1)', border: 'none', borderRadius: '50%',
              width: '44px', height: '44px', color: '#fff', fontSize: '24px', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000,
            }}
          >✕</button>

          {/* Prev button */}
          {galleryImages.length > 1 && (
            <button
              onClick={(e) => { e.stopPropagation(); setActivePhotoIndex((prev) => (prev! === 0 ? galleryImages.length - 1 : prev! - 1)); }}
              aria-label="Previous photo"
              style={{
                position: 'absolute', left: '20px', background: 'rgba(255, 255, 255, 0.1)', border: 'none',
                borderRadius: '50%', width: '44px', height: '44px', color: '#fff', fontSize: '24px',
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000,
              }}
            >‹</button>
          )}

          {/* Image container */}
          <div
            style={{ maxWidth: '90%', maxHeight: '80%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={galleryImages[activePhotoIndex]}
              alt={`${employee.firstName} ${employee.lastName} gallery photo ${activePhotoIndex + 1}`}
              style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', borderRadius: '8px', boxShadow: '0 8px 30px rgba(0,0,0,0.5)' }}
            />
          </div>

          {/* Next button */}
          {galleryImages.length > 1 && (
            <button
              onClick={(e) => { e.stopPropagation(); setActivePhotoIndex((prev) => (prev! === galleryImages.length - 1 ? 0 : prev! + 1)); }}
              aria-label="Next photo"
              style={{
                position: 'absolute', right: '20px', background: 'rgba(255, 255, 255, 0.1)', border: 'none',
                borderRadius: '50%', width: '44px', height: '44px', color: '#fff', fontSize: '24px',
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000,
              }}
            >›</button>
          )}

          {/* Indicator */}
          <div style={{ position: 'absolute', bottom: '20px', color: '#fff', fontSize: '14px', fontWeight: 600, background: 'rgba(0,0,0,0.4)', padding: '6px 12px', borderRadius: '20px' }}>
            {activePhotoIndex + 1} / {galleryImages.length}
          </div>
        </div>
      )}
    </>
  );
}
