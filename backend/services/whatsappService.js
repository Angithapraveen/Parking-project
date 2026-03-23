const dotenv = require('dotenv');
dotenv.config();

const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN;
const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID;
const WHATSAPP_VERSION = process.env.WHATSAPP_VERSION;

/**
 * WhatsApp Cloud API Service
 */
const whatsappService = {
  /**
   * Send a template message to a customer
   * @param {string} to - Destination phone number (+91...)
   * @param {string} templateName - Name of the template
   * @param {string} languageCode - Language code (e.g. en_US)
   * @param {Array} components - Values for the template placeholders
   */
  async sendTemplateMessage(to, templateName, languageCode = 'en_US', components = []) {
    try {
      if (!WHATSAPP_TOKEN || !PHONE_NUMBER_ID) {
        console.error('WhatsApp service not configured properly');
        return { success: false, message: 'WhatsApp service not configured' };
      }

      // Format phone number (remove +, ensure international format)
      const cleanTo = to.replace(/\D/g, '');

      const url = `https://graph.facebook.com/${WHATSAPP_VERSION}/${PHONE_NUMBER_ID}/messages`;
      
      const body = {
        messaging_product: 'whatsapp',
        to: cleanTo,
        type: 'template',
        template: {
          name: templateName,
          language: {
            code: languageCode
          },
          components: components
        }
      };

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${WHATSAPP_TOKEN}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });

      const data = await response.json();

      if (!response.ok) {
        console.error('WhatsApp API Error:', data);
        return { success: false, error: data };
      }

      return { success: true, data };
    } catch (error) {
      console.error('WhatsApp service error:', error);
      return { success: false, error: error.message };
    }
  },

  /**
   * Send a text message to a customer
   * @param {string} to - Destination phone number
   * @param {string} text - Message text
   */
  async sendTextMessage(to, text) {
    try {
      if (!WHATSAPP_TOKEN || !PHONE_NUMBER_ID) {
        return { success: false, message: 'WhatsApp service not configured' };
      }

      const cleanTo = to.replace(/\D/g, '');
      const url = `https://graph.facebook.com/${WHATSAPP_VERSION}/${PHONE_NUMBER_ID}/messages`;

      const body = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: cleanTo,
        type: 'text',
        text: {
          preview_url: false,
          body: text
        }
      };

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${WHATSAPP_TOKEN}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });

      const data = await response.json();

      if (!response.ok) {
        return { success: false, error: data };
      }

      return { success: true, data };
    } catch (error) {
      console.error('WhatsApp service error:', error);
      return { success: false, error: error.message };
    }
  }
};

module.exports = whatsappService;
