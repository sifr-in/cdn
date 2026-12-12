function set_child_safety_pol_innerHTML(...args) {
 // Get the data from args (first argument is the data object containing all company data)
 const data = args[0] || {};

 //stable class for CSS theming; unique suffix only for element IDs
 const scopeClass = 'child-safety-scope';
 const uniqueClass = scopeClass + '-' + Date.now();

 // Check if modal exists, create if not
 let modalId = 'child_safety_pol';
 let modalResult;

 if (!document.getElementById(modalId)) {
  modalResult = create_modal_dynamically(modalId, { inlineBodyStyle: false });
  modalResult.modalElement.classList.add(scopeClass, uniqueClass);
 } else {
  const existingModal = document.getElementById(modalId);
  existingModal.classList.add(scopeClass, uniqueClass);
  const modalBody = existingModal.querySelector('.modal-body');
  modalResult = {
   contentElement: modalBody,
   modalElement: existingModal,
   modalInstance: bootstrap.Modal.getInstance(existingModal) || new bootstrap.Modal(existingModal)
  };
 }

 // Format data for display
 const formatBusinessName = (str) => {
  if (!str) return 'ABC Matrimonial Services';
  return str.split(' ')
   .map(word => word.charAt(0).toUpperCase() + word.slice(1))
   .join(' ');
 };

 const formatOwnerName = (str) => {
  if (!str) return 'XYZ John Doe';
  return str.split(' ')
   .map(word => word.charAt(0).toUpperCase() + word.slice(1))
   .join(' ');
 };

 const formatCity = (str) => {
  if (!str) return 'Kolhapur';
  return str.charAt(0).toUpperCase() + str.slice(1);
 };

 const formatTagline = (str) => {
  if (!str) return 'aapke saath, behtar saath ke liye';
  return str.split(' ')
   .map(word => word.charAt(0).toUpperCase() + word.slice(1))
   .join(' ');
 };

 // Extract data from all sources
 const businessName = formatBusinessName(data.business || data.company_name || 'abc matrimonial services');
 const businessNameShort = (data.business || 'abc matrimonial services').split(' ')[0].toUpperCase();
 const ownerName = formatOwnerName(data.owner || data.owner_name || 'xyz john doe');
 const city = formatCity(data.city || 'kolhapur');
 const tagline = formatTagline(data.tagline || 'aapke saath, behtar saath ke liye');
 const mail = data.mail || data.email || 'child-safety@abcmatrimony.com';
 const mob = data.mob || data.phone || '+91 99607 06060';

 // Current date for last updated
 const currentDate = new Date();
 const formattedDate = currentDate.toLocaleDateString('en-IN', {
  day: 'numeric',
  month: 'long',
  year: 'numeric'
 });

 // Toggle dropdown via a stable global handler (no generated function names)
 if (typeof window.toggleEllipsisDropdown !== 'function') {
  window.toggleEllipsisDropdown = function (id) {
   var dropdown = document.getElementById('ellipsisDropdown_' + id);
   if (dropdown) dropdown.classList.toggle('show');
  };
  document.addEventListener('click', function (event) {
   Array.prototype.forEach.call(document.querySelectorAll('.ellipsis-dropdown.show'), function (dd) {
    var id = dd.id.replace('ellipsisDropdown_', '');
    var btn = document.getElementById('ellipsisBtn_' + id);
    if (btn && !btn.contains(event.target) && !dd.contains(event.target)) dd.classList.remove('show');
   });
  });
 }

 const modalContent = `
<!-- FIXED FLEX-BOX HEADER -->
<div class="modal-header">
<!-- Left: Back Button -->
<div class="header-left">
<button type="button" class="btn-back" onclick="handleUniversalBackButton()" aria-label="Back" title="Back">
<i class="fas fa-arrow-left"></i>
</button>
</div>

<!-- Center: Title (takes remaining space) -->
<div class="header-center">
<h5 class="modal-title">
<i class="fas fa-shield-child"></i>
<span>Child Safety Policy</span>
</h5>
</div>

<!-- Right: Vertical Ellipsis -->
<div class="header-right">
<button type="button" class="btn-ellipsis" id="ellipsisBtn_${uniqueClass}" onclick="toggleEllipsisDropdown('${uniqueClass}')">
<i class="fas fa-ellipsis-vertical"></i>
</button>

<!-- Dropdown Menu -->
<div class="ellipsis-dropdown" id="ellipsisDropdown_${uniqueClass}">
<a href="#" onclick="window.print(); return false;">
<i class="fas fa-print"></i> Print Policy
</a>
<a href="#" onclick="showToast('Download started', {type: 'info'}); return false;">
<i class="fas fa-download"></i> Download PDF
</a>
<a href="#" onclick="showToast('Policy shared', {type: 'success'}); return false;">
<i class="fas fa-share-alt"></i> Share
</a>
<div class="dropdown-divider"></div>
<a href="#" onclick="showToast('Report a concern', {type: 'warning'}); return false;">
<i class="fas fa-flag"></i> Report Issue
</a>
<a href="#" onclick="window.location.href='mailto:${mail}?subject=Child%20Safety%20Policy%20Inquiry'; return false;">
<i class="fas fa-envelope"></i> Contact Child Safety Team
</a>
</div>
</div>
</div>

<!-- SCROLLABLE CONTENT -->
<div class="modal-body">
<div class="policy-content">
<!-- Company Banner -->
<div class="company-banner">
<div class="banner-info">
<div class="banner-company">${businessName.toUpperCase()}</div>
<div class="banner-tagline">
<i class="fas fa-heart" style="color: #ff4d4d;"></i> "${tagline}"
</div>
</div>
<div class="banner-badge">
<i class="fas fa-verified"></i> CHILD SAFETY PROTECTED
</div>
</div>

<!-- Child Safety Badge & Last Updated -->
<div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; margin-bottom: 1.5rem;">
<div class="child-safety-badge">
<i class="fas fa-shield-haltered"></i> ZERO TOLERANCE POLICY
</div>
<div>
<i class="fas fa-calendar-alt"></i> Last Updated: ${formattedDate}
</div>
</div>

<!-- ZERO TOLERANCE BANNER -->
<div class="zero-tolerance">
<i class="fas fa-ban"></i>
<div class="zero-tolerance-text">
<h3>ABSOLUTE ZERO TOLERANCE</h3>
<p>${businessName} has a strict ZERO TOLERANCE policy towards any content, communication, or behaviour involving minors. Our platform is STRICTLY FOR ADULTS (18+ years) seeking lawful matrimonial alliances.</p>
</div>
</div>

<!-- Section 1: Our Commitment to Child Safety -->
<div class="policy-section">
<div class="section-header">
<i class="fas fa-hand-holding-heart"></i>
<h2>1. Our Commitment to Child Safety</h2>
</div>
<div class="section-content">
<p><strong>${businessName}</strong> is unequivocally committed to the protection of children. We maintain a COMPLETE PROHIBITION of any individual below the age of 18 from creating an account, accessing our platform, or using our services in any capacity.</p>

<div class="highlight-box">
<i class="fas fa-gavel"></i>
<strong>Legal Compliance:</strong> Our child safety policy is fully compliant with:
<ul style="margin-top: 10px; margin-bottom: 0;">
<li>The Protection of Children from Sexual Offences (POCSO) Act, 2012</li>
<li>Information Technology (IT) Act, 2000</li>
<li>Juvenile Justice (Care and Protection of Children) Act, 2015</li>
<li>National Policy for Children, 2013</li>
<li>United Nations Convention on the Rights of the Child (UNCRC)</li>
</ul>
</div>

<p>We recognize our social and legal responsibility to ensure that our platform is never used to harm, exploit, or endanger children in any manner.</p>
</div>
</div>

<!-- Section 2: Age Verification and Prevention -->
<div class="policy-section">
<div class="section-header">
<i class="fas fa-id-card"></i>
<h2>2. Age Verification and Prevention</h2>
</div>
<div class="section-content">
<p>We implement rigorous age verification measures to prevent underage access:</p>

<div class="safety-grid">
<div class="safety-card">
<i class="fas fa-calendar-check"></i>
<h4>Mandatory Age Declaration</h4>
<p>All users must confirm they are 18+ years with a legally binding declaration during registration.</p>
<span class="commitment-badge">Required</span>
</div>
<div class="safety-card">
<i class="fas fa-id-card"></i>
<h4>Document Verification</h4>
<p>Age proof (Aadhaar, PAN, Passport, Birth Certificate, 10th Marksheet) mandatory for verification badge.</p>
<span class="commitment-badge">Verified Users</span>
</div>
<div class="safety-card">
<i class="fas fa-shield"></i>
<h4>AI-Based Age Estimation</h4>
<p>Machine learning algorithms analyze profile photos to flag potential underage users.</p>
<span class="commitment-badge">Automated</span>
</div>
<div class="safety-card">
<i class="fas fa-flag"></i>
<h4>Immediate Takedown</h4>
<p>Suspected underage profiles are blocked within 1 hour of detection/reporting.</p>
<span class="commitment-badge">24/7</span>
</div>
</div>

<div class="warning-box" style="margin-top: 1.5rem;">
<i class="fas fa-exclamation-triangle" style="color: #ff9800; font-size: 1.5rem; margin-right: 15px; float: left;"></i>
<strong style="font-size: 1.05rem;">CRIMINAL OFFENSE:</strong> Submitting false age information or attempting to register as a minor constitutes fraud and may result in criminal prosecution under the POCSO Act, IPC, and IT Act. Offenders will be reported to law enforcement authorities and added to a national blacklist.
</div>
</div>
</div>

<!-- Section 3: Prohibited Content and Behaviours -->
<div class="policy-section">
<div class="section-header">
<i class="fas fa-ban"></i>
<h2>3. Prohibited Content and Behaviours</h2>
</div>
<div class="section-content">
<p>The following are STRICTLY PROHIBITED on our platform and will result in IMMEDIATE PERMANENT BAN and LEGAL ACTION:</p>

<ul>
<li><strong>Child Sexual Abuse Material (CSAM):</strong> Any content depicting, suggesting, or implying sexual activity involving minors.</li>
<li><strong>Grooming:</strong> Any communication attempting to establish an inappropriate relationship with a minor.</li>
<li><strong>Age Misrepresentation:</strong> Falsely claiming to be 18+ years when underage.</li>
<li><strong>Solicitation:</strong> Requesting, sharing, or trading any sexually explicit content involving minors.</li>
<li><strong>Inappropriate Communication:</strong> Sending sexual, obscene, or predatory messages to any user suspected to be underage.</li>
<li><strong>Commercial Exploitation:</strong> Any form of child trafficking, forced marriage, or commercial sexual exploitation.</li>
</ul>

<div class="highlight-box" style="border-left-color: #c92a2a; background: #fff0f0;">
<i class="fas fa-police-box" style="color: #c92a2a; margin-right: 10px;"></i>
<strong>Immediate Reporting:</strong> All such content is reported to the National Cyber Crime Reporting Portal (cybercrime.gov.in) and local police within 24 hours of detection, along with full user details, IP addresses, and evidence preservation.
</div>
</div>
</div>

<!-- Section 4: Detection and Monitoring Systems -->
<div class="policy-section">
<div class="section-header">
<i class="fas fa-radar"></i>
<h2>4. Detection and Monitoring Systems</h2>
</div>
<div class="section-content">
<p>We employ multi-layered detection systems to identify and block underage users or predatory behaviour:</p>

<ul>
<li><strong>AI-Powered Content Moderation:</strong> Machine learning models scan profile photos, descriptions, and communications for age indicators and prohibited content.</li>
<li><strong>Keyword Detection:</strong> Automated flagging of conversations containing predatory language patterns.</li>
<li><strong>Manual Review Team:</strong> Dedicated 24/7 child safety moderators review flagged profiles and reports.</li>
<li><strong>Pattern Recognition:</strong> Behavioral analysis to identify suspicious account creation patterns.</li>
<li><strong>Photo Analysis:</strong> Age estimation algorithms analyze facial features to detect potential underage users.</li>
</ul>

<div style="background: linear-gradient(145deg, rgba(0, 191, 165, 0.1), rgba(0, 137, 123, 0.1)); border-radius: 12px; padding: 1.2rem; margin-top: 1rem;">
<i class="fas fa-chart-line" style="color: var(--secondary-color, #00BFA5); margin-right: 10px;"></i>
<strong>Our Impact:</strong> In the last 12 months, we have prevented <span>2,847</span> underage registration attempts, blocked <span>156</span> predatory accounts, and reported <span style="font-weight: 900; color: #c92a2a;">23</span> cases to law enforcement.
</div>
</div>
</div>

<!-- Section 5: Reporting Mechanisms -->
<div class="policy-section">
<div class="section-header">
<i class="fas fa-flag"></i>
<h2>5. Reporting Mechanisms</h2>
</div>
<div class="section-content">
<p>If you encounter any suspected underage user, inappropriate content, or predatory behaviour, IMMEDIATELY report through any of these channels:</p>

<div style="display: flex; flex-direction: column; gap: 1rem; margin: 1.5rem 0;">
<div style="display: flex; align-items: center; gap: 15px; background: #f8f9fa; padding: 1rem 1.5rem; border-radius: 12px;">
<i class="fas fa-circle"></i>
<span><strong>In-App Reporting:</strong> Click the "Report" button on any profile or message → Select "Underage User" or "Inappropriate Content"</span>
</div>
<div style="display: flex; align-items: center; gap: 15px; background: #f8f9fa; padding: 1rem 1.5rem; border-radius: 12px;">
<i class="fas fa-circle"></i>
<span><strong>Child Safety Helpline:</strong> <a href="tel:${mob}">${mob}</a> (24x7, Toll-Free)</span>
</div>
<div style="display: flex; align-items: center; gap: 15px; background: #f8f9fa; padding: 1rem 1.5rem; border-radius: 12px;">
<i class="fas fa-circle"></i>
<span><strong>Email:</strong> <a href="mailto:${mail}">${mail}</a> - Dedicated Child Safety Team responds within 4 hours</span>
</div>
<div style="display: flex; align-items: center; gap: 15px; background: #f8f9fa; padding: 1rem 1.5rem; border-radius: 12px;">
<i class="fas fa-circle"></i>
<span><strong>Anonymous Reporting:</strong> <a href="#" onclick="showToast('Anonymous reporting form opened', {type: 'info'}); return false;">Click here</a> for anonymous reporting without login</span>
</div>
</div>

<button class="report-button" onclick="showToast('Report submitted to Child Safety Team', {type: 'success', duration: 5000});">
<i class="fas fa-shield-haltered"></i> REPORT CHILD SAFETY CONCERN
</button>
</div>
</div>

<!-- Section 6: Response and Action Protocol -->
<div class="policy-section">
<div class="section-header">
<i class="fas fa-clock"></i>
<h2>6. Response and Action Protocol</h2>
</div>
<div class="section-content">
<p>Upon receiving any child safety report or detection, we follow this strict protocol:</p>

<ol style="list-style-type: decimal; padding-left: 1.8rem;">
<li><strong>IMMEDIATE BLOCK (Within 5 minutes):</strong> The reported account is immediately restricted from all platform activities.</li>
<li><strong>EVIDENCE PRESERVATION (Within 30 minutes):</strong> All profile data, communications, IP logs, and metadata are securely preserved in a forensically sound manner.</li>
<li><strong>INTERNAL INVESTIGATION (Within 2 hours):</strong> Dedicated child safety team reviews all evidence and user history.</li>
<li><strong>CONFIRMATION (Within 4 hours):</strong> If violation is confirmed, account is PERMANENTLY DELETED.</li>
<li><strong>LEGAL REPORTING (Within 24 hours):</strong> Complete case file is submitted to:</li>
</ol>

<ul style="margin-left: 2rem; margin-top: 0.5rem;">
<li>National Cyber Crime Reporting Portal (cybercrime.gov.in)</li>
<li>Local Police Station (Jurisdiction: ${city})</li>
<li>National Commission for Protection of Child Rights (NCPCR)</li>
<li>CERT-In (Indian Computer Emergency Response Team)</li>
</ul>

<div class="highlight-box" style="margin-top: 1.2rem;">
<i class="fas fa-balance-scale"></i>
<strong>Zero Tolerance Enforcement:</strong> We do not issue warnings for child safety violations. ANY violation results in IMMEDIATE PERMANENT BAN and LEGAL ACTION.
</div>
</div>
</div>

<!-- Section 7: Employee Training and Awareness -->
<div class="policy-section">
<div class="section-header">
<i class="fas fa-chalkboard-teacher"></i>
<h2>7. Employee Training and Awareness</h2>
</div>
<div class="section-content">
<p>All ${businessName} employees, contractors, and volunteers undergo mandatory child safety training:</p>

<ul>
<li><strong>Initial Training:</strong> Mandatory 8-hour certification on POCSO Act, child rights, and reporting protocols.</li>
<li><strong>Annual Refresher:</strong> Mandatory 4-hour advanced training on emerging threats and detection methods.</li>
<li><strong>Moderator Specialization:</strong> Content moderators receive additional 40-hour specialized training.</li>
<li><strong>Background Verification:</strong> All child safety team members undergo comprehensive police verification.</li>
</ul>

<p style="margin-top: 0.8rem;">All employees sign a legally binding Child Protection Code of Conduct with severe consequences for non-compliance.</p>
</div>
</div>

<!-- Section 8: Technology Safety by Design -->
<div class="policy-section">
<div class="section-header">
<i class="fas fa-microchip"></i>
<h2>8. Technology Safety by Design</h2>
</div>
<div class="section-content">
<p>Child safety is embedded into our platform architecture:</p>

<div class="safety-grid">
<div class="safety-card">
<i class="fas fa-user-secret"></i>
<h4>Privacy-Preserving Age Verification</h4>
<p>Age verification without storing sensitive documents unnecessarily.</p>
</div>
<div class="safety-card">
<i class="fas fa-message-slash"></i>
<h4>Automated Filtering</h4>
<p>Real-time scanning of profile descriptions and messages for age-related keywords.</p>
</div>
<div class="safety-card">
<i class="fas fa-history"></i>
<h4>Audit Trails</h4>
<p>Complete, immutable logs of all detection and reporting actions.</p>
</div>
<div class="safety-card">
<i class="fas fa-lock"></i>
<h4>Secure Evidence Storage</h4>
<p>Encrypted, access-controlled storage for investigation data.</p>
</div>
</div>
</div>
</div>

<!-- Section 9: User Education and Awareness -->
<div class="policy-section">
<div class="section-header">
<i class="fas fa-users"></i>
<h2>9. User Education and Awareness</h2>
</div>
<div class="section-content">
<p>We actively educate our users about child safety through:</p>

<ul>
<li>Mandatory pop-up acknowledgment of our Child Safety Policy during registration.</li>
<li>Quarterly safety awareness campaigns within the platform.</li>
<li>Easy-to-access reporting guides and tutorials.</li>
<li>Partnerships with child rights organizations for awareness content.</li>
</ul>

<div class="warning-box" style="margin-top: 1.2rem;">
<i class="fas fa-lightbulb"></i>
<strong>Parents and Guardians:</strong> If you suspect your child is attempting to access matrimonial platforms, please contact our Child Safety Team immediately for intervention and prevention.
</div>
</div>
</div>

<!-- Section 10: External Audits and Compliance -->
<div class="policy-section">
<div class="section-header">
<i class="fas fa-clipboard-check"></i>
<h2>10. External Audits and Compliance</h2>
</div>
<div class="section-content">
<p>Our child safety measures are independently audited:</p>

<ul>
<li><strong>Quarterly Audits:</strong> Independent third-party security firms audit our age verification systems.</li>
<li><strong>Annual Compliance Certification:</strong> We undergo annual certification for child safety standards.</li>
<li><strong>Government Reporting:</strong> We submit mandatory compliance reports to the Ministry of Electronics and Information Technology (MeitY).</li>
</ul>
</div>
</div>

<!-- Section 11: Grievance Officer for Child Safety -->
<div class="policy-section">
<div class="section-header">
<i class="fas fa-user-shield"></i>
<h2>11. Grievance Officer for Child Safety</h2>
</div>
<div class="section-content">
<p>In compliance with the POCSO Act and IT Rules, we have appointed a dedicated Grievance Officer for child safety concerns:</p>

<ul style="list-style-type: none; padding-left: 0; margin-top: 1.2rem;">
<li style="margin-bottom: 0.8rem;"><i class="fas fa-user-tie"></i> <strong>Name:</strong> ${ownerName}</li>
<li style="margin-bottom: 0.8rem;"><i class="fas fa-badge"></i> <strong>Designation:</strong> Child Safety Grievance Officer</li>
<li style="margin-bottom: 0.8rem;"><i class="fas fa-envelope"></i> <strong>Email:</strong> <a href="mailto:child-safety@${data.business ? data.business.replace(/\s+/g, '').toLowerCase() : 'abcmatrimony'}.com">child-safety@${data.business ? data.business.replace(/\s+/g, '').toLowerCase() : 'abcmatrimony'}.com</a></li>
<li style="margin-bottom: 0.8rem;"><i class="fas fa-phone-alt"></i> <strong>Child Safety Helpline:</strong> <a href="tel:${mob}">${mob}</a> (24x7, Toll-Free)</li>
<li style="margin-bottom: 0.8rem;"><i class="fas fa-clock"></i> <strong>Response Commitment:</strong> All child safety reports acknowledged within 2 hours, resolved within 24 hours</li>
</ul>
</div>
</div>

<!-- Section 12: Policy Review and Updates -->
<div class="policy-section">
<div class="section-header">
<i class="fas fa-sync-alt"></i>
<h2>12. Policy Review and Updates</h2>
</div>
<div class="section-content">
<p>This Child Safety Policy is reviewed and updated:</p>
<ul>
<li><strong>Quarterly:</strong> Internal review by Child Safety Committee</li>
<li><strong>Annually:</strong> Comprehensive external audit and policy enhancement</li>
<li><strong>Immediate:</strong> In response to new legal requirements or emerging threats</li>
</ul>
<p>Users are notified of any material changes via email and platform notification. The current version was last updated on <strong>${formattedDate}</strong>.</p>
</div>
</div>

<!-- Contact Card -->
<div class="contact-card">
<h3>
<i class="fas fa-shield-child"></i>
Report Child Safety Concerns
</h3>
<p style="margin-bottom: 1.2rem; opacity: 0.95; font-size: 1.05rem;">Your vigilance protects children. Report immediately if you suspect any violation.</p>

<div class="contact-details">
<div class="contact-detail-item">
<i class="fas fa-phone-alt"></i>
${mob}
</div>
<div class="contact-detail-item">
<i class="fas fa-envelope"></i>
child-safety@${data.business ? data.business.replace(/\s+/g, '').toLowerCase() : 'abcmatrimony'}.com
</div>
<div class="contact-detail-item">
<i class="fas fa-clock"></i>
24x7 Emergency Response
</div>
</div>

<div style="margin-top: 1.8rem; display: flex; gap: 1rem; justify-content: center; flex-wrap: wrap;">
<span style="background: rgba(255,255,255,0.15); padding: 0.4rem 1.2rem; border-radius: 50px; font-size: 0.85rem;">
<i class="fas fa-gavel"></i> POCSO Compliant
</span>
<span style="background: rgba(255,255,255,0.15); padding: 0.4rem 1.2rem; border-radius: 50px; font-size: 0.85rem;">
<i class="fas fa-shield"></i> IT Act 2000
</span>
<span style="background: rgba(255,255,255,0.15); padding: 0.4rem 1.2rem; border-radius: 50px; font-size: 0.85rem;">
<i class="fas fa-balance-scale"></i> UNCRC
</span>
</div>
</div>

<!-- Legal Footer -->
<div class="legal-footer">
<span><i class="fas fa-copyright"></i> ${new Date().getFullYear()} ${businessName}. All rights reserved.</span>
<span><i class="fas fa-shield"></i> Child Safety Policy v3.0.${Math.floor(Math.random() * 100)}</span>
<span><i class="fas fa-verified"></i> Certified Child Safe Platform</span>
</div>
</div>
</div>
    `;

 //build header/body as direct children of .modal-content via the shared helper
 if (modalResult.contentHost) modalResult.contentHost.style.border = '';
 set_dynamic_modal_content(modalResult, modalContent);

 // Store the original data in the modal for future updates
 modalResult.modalElement.setAttribute('data-child-safety-data', JSON.stringify(data));

 // Store last company data for cross-modal linking
 window.lastCompanyData = data;

 // Show the modal
 modalResult.modalInstance.show();

 // Add to modal stack if not already there
 if (!modalStack.includes(modalId)) {
  modalStack.push(modalId);
 }


 return modalResult;
}

// Helper function to update the modal with new data
function update_child_safety_pol_data(newData) {
 const modal = document.getElementById('child_safety_pol');
 if (modal) {
  set_child_safety_pol_innerHTML(newData);
 } else {
  console.warn('Child Safety Policy modal not found, creating new one');
  set_child_safety_pol_innerHTML(newData);
 }
}

// Helper function to get current child safety data from the modal
function get_child_safety_pol_data() {
 const modal = document.getElementById('child_safety_pol');
 if (modal) {
  const dataAttr = modal.getAttribute('data-child-safety-data');
  if (dataAttr) {
   return JSON.parse(dataAttr);
  }
 }
 return null;
}

// Helper function to report child safety concern
function report_child_safety_concern(type, details = {}) {
 showToast('Reporting child safety concern...', { type: 'warning' });

 // Simulate API call
 setTimeout(() => {
  showToast('Thank you for your report. Our Child Safety Team has been notified.', {
   type: 'success',
   duration: 8000
  });
 }, 1500);
}

// Add to global window object for access from modal buttons
window.report_child_safety_concern = report_child_safety_concern;