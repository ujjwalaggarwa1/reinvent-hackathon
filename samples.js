/**
 * Synthesizes realistic printed contract pages onto an offscreen canvas and
 * records exact normalized [ymin, xmin, ymax, xmax] (0-1000) coordinates
 * for each predatory paragraph so Demo Mode aligns pixel-for-pixel.
 */
(function (root) {
  const DOCS = {
    saas: {
      title: 'CloudSync Enterprise SaaS Terms of Service',
      bsScore: 88,
      verdict: 'REDLINE REQUIRED BEFORE SIGNING',
      header: 'CLOUDSYNC INC. — MASTER SUBSCRIPTION & PRIVACY AGREEMENT (REV. 2026.4)',
      subheader: 'PLEASE READ CAREFULLY. BY CLICKING "ACCEPT" OR USING THE SERVICE, YOU AGREE TO ALL TERMS.',
      blocks: [
        {
          heading: '1. LICENSE GRANT & SERVICE ACCESS',
          text: 'Subject to timely payment of all applicable fees, CloudSync grants Customer a limited, non-exclusive, non-transferable license to access the web dashboard for internal business operations during the active subscription term.',
          trap: null
        },
        {
          heading: '2. AUTOMATIC RENEWAL & CANCELLATION LOCKOUT',
          text: 'Subscriptions automatically renew for successive 12-month periods at our then-current list price (up to 35% higher than promotional rates) unless written notice of non-renewal is sent via certified postal mail at least 60 days prior to expiration.',
          trap: {
            severity: 'critical',
            category: 'AUTO-RENEWAL TRAP',
            financial_risk: '+35% Annual Lock-in',
            street: 'They will auto-charge you for a full extra year at a 35% markup unless you mail a physical letter 60 days early.',
            counter_move: 'Strike Section 2 and require 30-day email cancellation notice with explicit opt-in renewal at the original promotional rate.'
          }
        },
        {
          heading: '3. COMMERCIAL DATA MONETIZATION & AI TRAINING',
          text: 'Customer grants Provider a perpetual, irrevocable, worldwide, royalty-free license to sublicense, sell, and commercially distribute anonymized usage logs, uploaded files, and behavioral telemetry to third-party data brokers and AI model partners.',
          trap: {
            severity: 'critical',
            category: 'DATA SELLING',
            financial_risk: 'Permanent IP / Data Loss',
            street: 'They claim permanent rights to sell your uploaded files and usage data to data brokers and AI companies.',
            counter_move: 'Delete Section 3 data-sublicense language; restrict data processing strictly to delivering the contracted service with zero third-party resale or AI training.'
          }
        },
        {
          heading: '4. MANDATORY ARBITRATION & CLASS ACTION WAIVER',
          text: 'Any dispute arising out of this Agreement shall be resolved exclusively by binding individual arbitration in Delaware. You irrevocably waive your right to a jury trial or to participate in any class-action lawsuit.',
          trap: {
            severity: 'warning',
            category: 'RIGHTS WAIVER',
            financial_risk: 'Arbitration Fees ($1,500+)',
            street: 'If they rip you off, you cannot sue them in court or join a class action—you must pay for private arbitration.',
            counter_move: 'Opt out of binding arbitration in writing within 30 days of account creation and preserve small-claims court jurisdiction.'
          }
        }
      ]
    },
    gym: {
      title: 'Apex 24/7 Fitness Membership Agreement',
      bsScore: 92,
      verdict: 'HIGH RISK // PREDATORY LOCK-IN',
      header: 'APEX ATHLETIC CLUBS LLC — BINDING MEMBERSHIP & LIABILITY CONTRACT',
      subheader: 'MEMBER COPY // VALID AT ALL PARTICIPATING FRANCHISE LOCATIONS',
      blocks: [
        {
          heading: '1. MONTHLY DUES & FACILITY ACCESS',
          text: 'Member agrees to pay $49.00 per month on the 1st of each calendar month for standard gym floor access, locker rooms, and group conditioning classes during staffed hours.',
          trap: null
        },
        {
          heading: '2. IN-PERSON CANCELLATION & LIQUIDATED FEE',
          text: 'Cancellation requests are NOT accepted by phone, email, or online portal. Member must appear in person at the home club between 9:00 AM and 3:00 PM on a Tuesday, pay a $175 early termination fee, and continue paying dues for 45 days.',
          trap: {
            severity: 'critical',
            category: 'CANCELLATION MAZE',
            financial_risk: '$175 + 45 Days Dues',
            street: 'You can only cancel in person on a Tuesday morning, and they still charge you $175 plus 45 extra days.',
            counter_move: 'Demand written addendum allowing online/email cancellation with 15 days notice and $0 termination fee, or pay via virtual single-use card.'
          }
        },
        {
          heading: '3. COMPLETE BODILY INJURY & NEGLIGENCE WAIVER',
          text: 'Member assumes all risk of injury or death, including injuries caused by defective gym equipment or the active negligence of Club employees, and releases Club from all liability whatsoever.',
          trap: {
            severity: 'critical',
            category: 'LIABILITY WAIVER',
            financial_risk: 'Uncapped Medical Risk',
            street: 'Even if their broken machine injures you because their staff was negligent, you agreed not to hold them responsible.',
            counter_move: 'Strike "active negligence of Club employees" and "defective gym equipment"—waivers cannot lawfully excuse gross negligence.'
          }
        },
        {
          heading: '4. UNILATERAL RATE INCREASES',
          text: 'Club reserves the right to increase monthly dues and annual "facility enhancement fees" at any time with 7 days notice posted on the front desk bulletin board.',
          trap: {
            severity: 'warning',
            category: 'HIDDEN FEE HIKE',
            financial_risk: 'Unlimited Price Hikes',
            street: 'They can jack up your monthly price anytime just by taping a note to the front desk.',
            counter_move: 'Require 30 days direct email notice for any fee change and an automatic penalty-free right to cancel if rates increase.'
          }
        }
      ]
    },
    medical: {
      title: 'QuickCare Telehealth & HIPAA Data Waiver',
      bsScore: 81,
      verdict: 'PRIVACY ALERT // OPT OUT OF DATA SHARING',
      header: 'QUICKCARE DIGITAL HEALTH — PATIENT CONSENT & DATA AUTHORIZATION',
      subheader: 'REQUIRED FOR TELEHEALTH CONSULTATION AND DIGITAL PRESCRIPTION ROUTING',
      blocks: [
        {
          heading: '1. TELEHEALTH CONSULTATION CONSENT',
          text: 'I consent to receive medical evaluation and consultation via encrypted video or asynchronous messaging from a licensed clinician affiliated with QuickCare Digital Health.',
          trap: null
        },
        {
          heading: '2. THIRD-PARTY MARKETING & PHARMACY SHARING',
          text: 'By signing below, you authorize QuickCare to share your diagnostic codes, symptom history, and prescription inquiries with affiliated pharmaceutical marketers, insurance analytics vendors, and advertising networks outside HIPAA protections.',
          trap: {
            severity: 'critical',
            category: 'MEDICAL DATA SALE',
            financial_risk: 'Non-HIPAA Exposure',
            street: 'This lets them hand your private medical symptoms and prescriptions to ad networks and pharma marketers.',
            counter_move: 'Submit a formal HIPAA Authorization Revocation refusing all marketing, ad-network, and third-party analytics sharing.'
          }
        },
        {
          heading: '3. NO-REFUND & AUTOMATED BILLING AUTHORIZATION',
          text: 'Consultation fees are non-refundable even if no prescription is issued or technical connectivity fails on Provider servers. Provider may re-attempt declined card charges up to 6 times over 30 days.',
          trap: {
            severity: 'warning',
            category: 'BILLING TRAP',
            financial_risk: 'Overdraft / Retry Risk',
            street: 'No refunds even if their app crashes mid-visit, and they will keep retrying your card 6 times.',
            counter_move: 'Require full refund guarantee for Provider-side technical failures and revoke recurring ACH/card retry authorization.'
          }
        }
      ]
    },
    lease: {
      title: 'RentEasy Residential Lease Agreement',
      bsScore: 86,
      verdict: 'DO NOT SIGN // ILLEGAL-LEANING CLAUSES',
      header: 'RENTEASY PROPERTIES LLC — STANDARD 12-MONTH RESIDENTIAL LEASE',
      subheader: 'APARTMENT UNIT #4B // SECURITY DEPOSIT & ENTRY TERMS',
      blocks: [
        {
          heading: '1. BASE RENT & UTILITIES',
          text: 'Tenant agrees to pay $2,150.00 per month due on the 1st. Water and trash removal are included; electricity and internet are billed directly to Tenant.',
          trap: null
        },
        {
          heading: '2. NON-REFUNDABLE DEPOSIT & CLEANING DEDUCTION',
          text: 'Upon move-out, Landlord shall automatically deduct a mandatory $650 "turnkey restoration fee" from the security deposit regardless of apartment condition, and may hold remaining funds for up to 90 days.',
          trap: {
            severity: 'critical',
            category: 'DEPOSIT THEFT',
            financial_risk: '$650 Guaranteed Loss',
            street: 'They automatically steal $650 from your security deposit for cleaning even if you leave the place spotless.',
            counter_move: 'Strike the automatic $650 fee; require itemized receipts for actual damages beyond normal wear and tear within statutory state deadlines.'
          }
        },
        {
          heading: '3. UNANNOUNCED LANDLORD ENTRY WAIVER',
          text: 'Tenant waives statutory 24-hour advance notice requirements and permits Landlord or contractors to enter the premises at any time with or without Tenant present for inspections or showings.',
          trap: {
            severity: 'critical',
            category: 'PRIVACY INVASION',
            financial_risk: 'Zero Privacy Protection',
            street: 'You are signing away your legal right to 24-hour notice before the landlord walks into your apartment.',
            counter_move: 'Restore mandatory 24-hour written advance notice for all non-emergency entries during reasonable daytime hours.'
          }
        }
      ]
    }
  };

  function wrapLines(ctx, text, maxWidth) {
    const words = text.split(/\s+/);
    const lines = [];
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function renderSample(key) {
    const doc = DOCS[key] || DOCS.saas;
    const width = 900;
    const height = 1160;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#12151c';
    ctx.fillRect(0, 0, width, height);

    const padX = 48;
    const padY = 36;
    const paperW = width - padX * 2;
    const paperH = height - padY * 2;

    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(padX + 8, padY + 10, paperW, paperH);

    ctx.fillStyle = '#f5f2eb';
    ctx.fillRect(padX, padY, paperW, paperH);

    ctx.fillStyle = '#1d222b';
    ctx.fillRect(padX + 44, padY + 42, paperW - 88, 3);

    ctx.fillStyle = '#111318';
    ctx.font = 'bold 21px Georgia, serif';
    ctx.fillText(doc.header, padX + 44, padY + 76, paperW - 88);

    ctx.fillStyle = '#555c68';
    ctx.font = 'bold 12px "Courier New", monospace';
    ctx.fillText(doc.subheader, padX + 44, padY + 100, paperW - 88);

    ctx.fillStyle = '#c9c4b8';
    ctx.fillRect(padX + 44, padY + 116, paperW - 88, 1);

    let y = padY + 154;
    const contentX = padX + 44;
    const contentW = paperW - 88;
    const clauses = [];

    for (const block of doc.blocks) {
      const boxTop = y - 18;

      ctx.fillStyle = '#111318';
      ctx.font = 'bold 15px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(block.heading, contentX, y);
      y += 26;

      ctx.fillStyle = '#2a2f3a';
      ctx.font = '15px Georgia, serif';
      const lines = wrapLines(ctx, block.text, contentW);
      for (const line of lines) {
        ctx.fillText(line, contentX, y);
        y += 23;
      }

      const boxBottom = y - 4;

      if (block.trap) {
        const ymin = Math.round((boxTop / height) * 1000);
        const xmin = Math.round(((contentX - 10) / width) * 1000);
        const ymax = Math.round((boxBottom / height) * 1000);
        const xmax = Math.round(((contentX + contentW + 10) / width) * 1000);

        clauses.push({
          severity: block.trap.severity,
          category: block.trap.category,
          financial_risk: block.trap.financial_risk,
          box_2d: [ymin, xmin, ymax, xmax],
          original_snippet: block.text,
          street_translation: block.trap.street,
          counter_move: block.trap.counter_move
        });
      }

      y += 30;
    }

    const sigY = padY + paperH - 86;
    ctx.fillStyle = '#8b9099';
    ctx.fillRect(contentX, sigY, 260, 1);
    ctx.fillRect(contentX + 340, sigY, 200, 1);
    ctx.font = '12px "Courier New", monospace';
    ctx.fillStyle = '#555c68';
    ctx.fillText('AUTHORIZED SIGNATURE', contentX, sigY + 18);
    ctx.fillText('DATE', contentX + 340, sigY + 18);

    return {
      dataUrl: canvas.toDataURL('image/png'),
      width,
      height,
      analysis: {
        document_type: doc.title,
        overall_bs_score: doc.bsScore,
        overall_verdict: doc.verdict,
        clauses
      }
    };
  }

  /**
   * Renders user-pasted legalese text onto a clean paper sheet image
   * so Gemini 2.5 Flash can scan and return spatial box_2d highlights.
   */
  function renderTextAsDocument(rawText) {
    const width = 900;
    const padX = 48;
    const contentW = width - padX * 2 - 88;

    const measureCanvas = document.createElement('canvas');
    const mCtx = measureCanvas.getContext('2d');
    mCtx.font = '15px Georgia, serif';

    const paragraphs = rawText
      .split(/\n+/)
      .map((p) => p.trim())
      .filter(Boolean);

    const wrappedParagraphs = paragraphs.map((p) => wrapLines(mCtx, p, contentW));
    const totalLines = wrappedParagraphs.reduce((sum, lines) => sum + lines.length, 0);
    const height = Math.max(820, Math.min(2000, 240 + totalLines * 24 + paragraphs.length * 18));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#12151c';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#f5f2eb';
    ctx.fillRect(padX, 36, width - padX * 2, height - 72);

    ctx.fillStyle = '#111318';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText('SUBMITTED LEGAL DOCUMENT — TEXT INGESTION', padX + 44, 86, contentW);

    ctx.fillStyle = '#c9c4b8';
    ctx.fillRect(padX + 44, 102, contentW, 1);

    let y = 140;
    ctx.fillStyle = '#222630';
    ctx.font = '15px Georgia, serif';

    for (const lines of wrappedParagraphs) {
      for (const line of lines) {
        if (y > height - 60) break;
        ctx.fillText(line, padX + 44, y);
        y += 24;
      }
      y += 16;
    }

    return {
      dataUrl: canvas.toDataURL('image/png'),
      width,
      height
    };
  }

  const api = { DOCS, wrapLines, renderSample, renderTextAsDocument };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.SampleContracts = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
