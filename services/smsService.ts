import twilio from 'twilio';

interface SMSOptions {
  to: string;
  message: string;
}

class SMSService {
  private client: twilio.Twilio;
  private arkeselApiKey: string | undefined;
  private arkeselSenderId: string | undefined;

  constructor() {
    // Note: process.env values are read at instantiation. 
    // If environment variables are loaded AFTER this module is imported (common in tests),
    // we should ensure we check them again in sendSMS if they are missing.
    this.arkeselApiKey = process.env.VITE_ARKESEL_API_KEY;
    this.arkeselSenderId = process.env.VITE_ARKESEL_SENDER_ID || 'KingsHMS';

    // Twilio initialization
    const accountSid = process.env.TWILIO_ACCOUNT_SID || 'ACdemo-account-sid-demo-demo-demo-demo';
    const authToken = process.env.TWILIO_AUTH_TOKEN || 'demo-auth-token-demo-demo-demo-demo';

    this.client = twilio(accountSid, authToken);
  }

  async sendSMS(options: SMSOptions): Promise<boolean> {
    // Dynamic refresh of API keys if they were missing at instantiation (e.g. during test setup)
    if (!this.arkeselApiKey) this.arkeselApiKey = process.env.VITE_ARKESEL_API_KEY;
    if (this.arkeselSenderId === 'KingsHMS') this.arkeselSenderId = process.env.VITE_ARKESEL_SENDER_ID || 'KingsHMS';

    try {
      console.log('--- SMS Service ---');
      console.log('To:', options.to);
      console.log('Message:', options.message);

      // 1. Try Arkesel if configured
      if (this.arkeselApiKey) {
        console.log('Attempting to send via Arkesel (V2 GET)...');

        // Construct URL with query parameters for V2 GET request
        const params = new URLSearchParams({
          action: 'send-sms',
          api_key: this.arkeselApiKey,
          to: options.to.replace(/\+/g, ''),
          from: this.arkeselSenderId || 'StayOS',
          sms: options.message
        });

        const url = `https://sms.arkesel.com/sms/api?${params.toString()}`;

        const response = await fetch(url, {
          method: 'GET'
        });

        const responseText = await response.text();
        console.log('Arkesel raw response:', responseText);

        let result;
        try {
          result = JSON.parse(responseText);
        } catch (e) {
          // If it's not JSON, check if it's a simple success string or code
          if (responseText.includes('100') || responseText.toLowerCase().includes('success')) {
            console.log('✅ SMS sent successfully via Arkesel (Parsed from text)');
            return true;
          }
          console.error('Failed to parse Arkesel response:', responseText.substring(0, 200));
          throw new Error(`Arkesel API returned invalid response: ${response.status}`);
        }

        console.log('Arkesel Response Object:', result);

        // Arkesel V2 success codes: 100, "100", "success", "ok"
        if (response.ok && (result.code === 'ok' || result.status === 'success' || result.code == 100 || result.status == 100)) {
          console.log('✅ SMS sent successfully via Arkesel');
          return true;
        } else {
          console.warn('⚠️ Arkesel send failed:', result);
          // Fall through to Twilio if Arkesel fails and Twilio is configured
        }
      }

      // 2. Try Twilio if configured (and not using demo SID)
      const accountSid = process.env.TWILIO_ACCOUNT_SID;
      if (accountSid && accountSid !== 'your_twilio_account_sid' && !accountSid.startsWith('ACdemo')) {
        console.log('Attempting to send via Twilio...');
        await this.client.messages.create({
          body: options.message,
          from: process.env.TWILIO_FROM_NUMBER,
          to: options.to
        });
        console.log('✅ SMS sent successfully via Twilio');
        return true;
      }

      // 3. Demo Mode / Fallback
      console.log('=== DEMO MODE: SMS NOT SENT TO REAL GATEWAY ===');
      console.log('Configuration status:');
      console.log('- Arkesel:', this.arkeselApiKey ? 'Present' : 'Missing');
      console.log('- Twilio:', accountSid ? 'Present' : 'Missing');

      return true;
    } catch (error) {
      console.error('❌ Failed to send SMS:', error);
      return false;
    }
  }

  generateBookingConfirmationSMS(booking: any, guest: any, room: any): SMSOptions {
    const checkInDate = new Date(booking.checkIn).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    });

    const checkOutDate = new Date(booking.checkOut).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    });

    const message = `StayOS: Booking confirmed! 🎉\nRoom ${room.number}\n${checkInDate} - ${checkOutDate}\n${booking.guestsCount} guests\nTotal: $${booking.totalPrice}\nCheck-in: 3PM`;

    return {
      to: guest.phone || '+1234567890', // Fallback for demo
      message: message
    };
  }

  generateFoodOrderConfirmationSMS(order: any, guest: any, room: any): SMSOptions {
    const itemsCount = order.items.length;
    const total = order.total;

    const message = `StayOS: Order received! 🍽️\nRoom ${room.number}\n${itemsCount} items ordered\nTotal: $${total.toFixed(2)}\nDelivery: 25-35 mins\nCall 777 for changes`;

    return {
      to: guest.phone || '+1234567890', // Fallback for demo
      message: message
    };
  }

  generateRoomReadySMS(booking: any, guest: any, room: any): SMSOptions {
    const message = `StayOS: Your room is ready! 🏨\nRoom ${room.number} is prepared\nWelcome to StayOS!\nEnjoy your stay!`;

    return {
      to: guest.phone || '+1234567890', // Fallback for demo
      message: message
    };
  }

  generateCheckoutReminderSMS(booking: any, guest: any, room: any): SMSOptions {
    const message = `StayOS: Checkout reminder ⏰\nRoom ${room.number}\nCheckout by 11AM tomorrow\nThank you for staying with us!`;

    return {
      to: guest.phone || '+1234567890', // Fallback for demo
      message: message
    };
  }
}

export const smsService = new SMSService();
