function set_conta_us_innerHTML(...args) {
 // Get the data from args (first argument is the data object)
 const data = args[0] || {};

 // Create unique class for scoping
 const uniqueClass = 'contus-scope';

 // Check if modal exists, create if not
 let modalId = 'conta_us';
 let modalResult;

 if (!document.getElementById(modalId)) {
  modalResult = create_modal_dynamically(modalId, { inlineBodyStyle: false });
  modalResult.modalElement.classList.add(uniqueClass);
 } else {
  const existingModal = document.getElementById(modalId);
  existingModal.classList.add(uniqueClass);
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

 const businessName = formatBusinessName(data.business || 'abc matrimonial services');
 const city = formatCity(data.city || 'kolhapur');
 const tagline = formatTagline(data.tagline || 'aapke saath, behtar saath ke liye');
 const mail = data.mail || 'contact@abcmatrimony.com';
 const mob = data.mob || '+91 98765 43210';

 // Generate unique IDs for form fields
 const nameInputId = `contus_name_${Date.now()}`;
 const emailInputId = `contus_email_${Date.now()}`;
 const messageInputId = `contus_message_${Date.now()}`;
 const submitBtnId = `contus_submit_${Date.now()}`;

 // Build the modal content
 const modalContent = `
        <div class="modal-header d-flex align-items-center">
            <button type="button" class="btn-back" onclick="handleUniversalBackButton()" aria-label="Back" title="Back">
                <i class="fas fa-arrow-left"></i>
            </button>
            <h5 class="modal-title">
                <i class="fas fa-envelope"></i> Contact Us
            </h5>
        </div>
        <div class="modal-body">
            <!-- Company Information Card -->
            <div class="company-info-card">
                <div class="company-name">${businessName}</div>
                <div class="company-tagline">
                    <i class="fas fa-heart"></i> "${tagline}"
                </div>
                
                <div class="company-contact-details">
                    <div class="contact-item">
                        <i class="fas fa-map-marker-alt"></i>
                        <span>Based in:</span>
                        <span class="contact-value">${city}</span>
                    </div>
                    <div class="contact-item">
                        <i class="fas fa-envelope"></i>
                        <span>Email:</span>
                        <span class="contact-value">${mail}</span>
                    </div>
                    <div class="contact-item">
                        <i class="fas fa-phone-alt"></i>
                        <span>Mobile:</span>
                        <span class="contact-value">${mob}</span>
                    </div>
                </div>
            </div>
            
            <!-- Contact Form -->
            
            <div class="contact-form">
            <div class="form-title">
                <i class="fas fa-paper-plane"></i> Send us a message
            </div>
                <form id="contactForm_${uniqueClass}" onsubmit="event.preventDefault(); handleContactSubmit('${uniqueClass}')">
                    <!-- Name Field -->
                    <div class="form-group">
                        <label>
                            <i class="fas fa-user"></i> Full Name
                            <span class="required-star">*</span>
                        </label>
                        <input type="text" 
                               class="form-control" 
                               id="${nameInputId}"
                               placeholder="Enter your full name" 
                               required
                               autocomplete="name">
                        <div class="validation-feedback" id="name_feedback_${uniqueClass}"></div>
                    </div>
                    
                    <!-- Email Field -->
                    <div class="form-group">
                        <label>
                            <i class="fas fa-at"></i> Email Address
                            <span class="required-star">*</span>
                        </label>
                        <input type="email" 
                               class="form-control" 
                               id="${emailInputId}"
                               placeholder="Enter your email address" 
                               required
                               autocomplete="email">
                        <div class="validation-feedback" id="email_feedback_${uniqueClass}"></div>
                    </div>
                    
                    <!-- Message Field -->
                    <div class="form-group">
                        <label>
                            <i class="fas fa-comment-dots"></i> Message
                            <span class="required-star">*</span>
                        </label>
                        <textarea class="form-control" 
                                  id="${messageInputId}"
                                  placeholder="Type your message here..." 
                                  required
                                  rows="5"></textarea>
                        <div class="validation-feedback" id="message_feedback_${uniqueClass}"></div>
                    </div>
                    
                    <!-- Submit Button -->
                    <button type="submit" class="btn-submit" id="${submitBtnId}">
                        <i class="fas fa-paper-plane"></i> Send Message
                    </button>
                    
                    <div class="form-footer-text">
                        <i class="fas fa-shield-alt"></i>
                        Your information is secure with us
                    </div>
                </form>
            </div>
        </div>
    `;

 //build header/body as direct children of .modal-content via the shared helper
 if (modalResult.contentHost) modalResult.contentHost.style.border = '';
 set_dynamic_modal_content(modalResult, modalContent);

 // Store the original data in the modal for future updates
 modalResult.modalElement.setAttribute('data-contact-data', JSON.stringify(data));

 // Add form submission handler to window for global access
 window.handleContactSubmit = async function (scopedClass) {
  const form = document.querySelector(`.${scopedClass} #contactForm_${scopedClass}`);
  const nameInput = document.querySelector(`.${scopedClass} #${nameInputId}`);
  const emailInput = document.querySelector(`.${scopedClass} #${emailInputId}`);
  const messageInput = document.querySelector(`.${scopedClass} #${messageInputId}`);
  const submitBtn = document.querySelector(`.${scopedClass} #${submitBtnId}`);

  // Reset validation feedback
  document.querySelectorAll(`.${scopedClass} .validation-feedback`).forEach(el => el.style.display = 'none');

  let isValid = true;

  // Validate Name
  if (!nameInput.value.trim()) {
   showValidationError(`.${scopedClass} #name_feedback_${scopedClass}`, 'Please enter your name');
   isValid = false;
  } else if (nameInput.value.trim().length < 2) {
   showValidationError(`.${scopedClass} #name_feedback_${scopedClass}`, 'Name must be at least 2 characters');
   isValid = false;
  }

  // Validate Email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailInput.value.trim()) {
   showValidationError(`.${scopedClass} #email_feedback_${scopedClass}`, 'Please enter your email address');
   isValid = false;
  } else if (!emailRegex.test(emailInput.value.trim())) {
   showValidationError(`.${scopedClass} #email_feedback_${scopedClass}`, 'Please enter a valid email address');
   isValid = false;
  }

  // Validate Message
  if (!messageInput.value.trim()) {
   showValidationError(`.${scopedClass} #message_feedback_${scopedClass}`, 'Please enter your message');
   isValid = false;
  } else if (messageInput.value.trim().length < 10) {
   showValidationError(`.${scopedClass} #message_feedback_${scopedClass}`, 'Message must be at least 10 characters');
   isValid = false;
  }

  if (isValid) {
   // Disable submit button to prevent double submission
   submitBtn.disabled = true;
   submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';

   // Prepare form data
   const formData = new FormData();
   formData.append('nm', nameInput.value.trim());
   formData.append('nu', emailInput.value.trim());
   formData.append('ms', messageInput.value.trim());

   try {
    // Make API call to your PHP endpoint 
    const response = await fetch(data.emailEndPoint, {
     method: 'POST',
     body: formData
    });

    const responseText = await response.text();

    if (response.ok) {
     // Show success message
     if (typeof showToast === 'function') {
      showToast('Message sent successfully! We\'ll get back to you soon.', {
       type: 'success',
       duration: 5000,
       position: 'top'
      });
     } else {
      alert('Message sent successfully!');
     }

     // Clear form
     nameInput.value = '';
     emailInput.value = '';
     messageInput.value = '';

     // Close modal after 2 seconds
     setTimeout(() => {
      const modal = document.getElementById('conta_us');
      if (modal) {
       const bsModal = bootstrap.Modal.getInstance(modal);
       if (bsModal) bsModal.hide();
      }
     }, 2000);
    } else {
     throw new Error(responseText || 'Failed to send message');
    }
   } catch (error) {
    console.error('Contact form error:', error);
    if (typeof showToast === 'function') {
     showToast('Failed to send message. Please try again later.', {
      type: 'error',
      duration: 5000,
      position: 'top'
     });
    } else {
     alert('Failed to send message. Please try again later.');
    }
   } finally {
    // Re-enable submit button
    submitBtn.disabled = false;
    submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Send Message';
   }
  }
 };

 // Helper function to show validation error
 function showValidationError(selector, message) {
  const feedbackEl = document.querySelector(selector);
  if (feedbackEl) {
   feedbackEl.textContent = message;
   feedbackEl.style.display = 'block';
  }
 }

 // Show the modal
 modalResult.modalInstance.show();

 // Add to modal stack if not already there
 if (!modalStack.includes(modalId)) {
  modalStack.push(modalId);
 }

 // Focus on name input when modal is shown
 modalResult.modalElement.addEventListener('shown.bs.modal', function () {
  const nameInput = document.querySelector(`.${uniqueClass} #${nameInputId}`);
  if (nameInput) {
   nameInput.focus();
  }
 }, { once: true });

 console.log(`Contact Us modal displayed for ${businessName}`);

 return modalResult;
}

// Add a helper function to update the modal with new company data
function update_conta_us_data(newData) {
 const modal = document.getElementById('conta_us');
 if (modal) {
  set_conta_us_innerHTML(newData);
 } else {
  console.warn('Contact Us modal not found, creating new one');
  set_conta_us_innerHTML(newData);
 }
}

// Add a helper function to get current contact data from the modal
function get_conta_us_data() {
 const modal = document.getElementById('conta_us');
 if (modal) {
  const dataAttr = modal.getAttribute('data-contact-data');
  if (dataAttr) {
   return JSON.parse(dataAttr);
  }
 }
 return null;
}

// Add a helper function to pre-fill the contact form
function prefill_conta_us_form(formData) {
 const modal = document.getElementById('conta_us');
 if (!modal) {
  console.warn('Contact Us modal not found');
  return false;
 }

 const uniqueClass = Array.from(modal.classList).find(cls => cls === 'contus-scope');
 if (uniqueClass) {
  const nameInput = modal.querySelector(`.${uniqueClass} input[placeholder*="full name"]`);
  const emailInput = modal.querySelector(`.${uniqueClass} input[type="email"]`);
  const messageInput = modal.querySelector(`.${uniqueClass} textarea`);

  if (formData.name && nameInput) nameInput.value = formData.name;
  if (formData.email && emailInput) emailInput.value = formData.email;
  if (formData.message && messageInput) messageInput.value = formData.message;

  return true;
 }

 return false;
}

//the csh row registers "showContactModal" as both check and run function;
//this alias makes that name available to loadExe2Fn and the drawer menu
window.showContactModal = function () {
 var P = window[my1uzr.worknOnPg] || {};
 return set_conta_us_innerHTML(P.appInfo || P.clientConfig || {});
};