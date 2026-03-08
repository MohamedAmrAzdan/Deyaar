/**
 * @NApiVersion 2.1
 */
define(['N/ui/serverWidget', 'N/log'], function(ui, log) {

    const LOG_PREFIX = '[VIEW_UTILS]';

    function displaySuccessPage(response, data) {
        try {
            log.debug(LOG_PREFIX, 'Rendering success page');

            const form = ui.createForm({
                title: 'Payment Successful'
            });

            const messageBanner = data.messageConfig ? createMessageBanner(data.messageConfig) : '';

            form.addField({
                id: 'custpage_success_message',
                type: ui.FieldType.INLINEHTML,
                label: 'Message'
            }).defaultValue = `
                <div style="padding: 20px; text-align: center;">

                    <h1 style="color: green;">Payment Successful!</h1>
                    <p>Your payment has been processed successfully.</p>
                    <hr/>
                    <table style="margin: 20px auto; text-align: left;">
                        <tr>
                            <td><strong>Order Reference:</strong></td>
                            <td>${data.orderRef}</td>
                        </tr>
                        <tr>
                            <td><strong>Transaction ID:</strong></td>
                            <td>${data.transactionId}</td>
                        </tr>
                        <tr>
                            <td><strong>Status:</strong></td>
                            <td>${data.paymentDetails.status}</td>
                        </tr>
                        <tr>
                            <td><strong>Amount:</strong></td>
                            <td>${formatAmount(data.processResult.amounts)}</td>
                        </tr>
                    </table>
                    <p><a href="/">Return to Home</a></p>
                </div>
            `;

            response.writePage(form);

        } catch (error) {
            log.error(LOG_PREFIX, `Error displaying success page: ${error.message}`);
            throw error;
        }
    }

    function displayPaymentFailedPage(response, paymentDetails, messageConfig) {
        try {
            log.debug(LOG_PREFIX, 'Rendering payment failed page');

            const form = ui.createForm({
                title: 'Payment Failed'
            });

            const messageBanner = messageConfig ? createMessageBanner(messageConfig) : '';

            form.addField({
                id: 'custpage_failed_message',
                type: ui.FieldType.INLINEHTML,
                label: 'Message'
            }).defaultValue = `
                <div style="padding: 20px; text-align: center;">
                    ${messageBanner}
                    <h1 style="color: red;">Payment Failed</h1>
                    <p>Your payment could not be processed.</p>
                    <hr/>
                    <table style="margin: 20px auto; text-align: left;">
                        <tr>
                            <td><strong>Status:</strong></td>
                            <td>${paymentDetails.status}</td>
                        </tr>
                        <tr>
                            <td><strong>Message:</strong></td>
                            <td>${paymentDetails.message || 'Payment was not completed'}</td>
                        </tr>
                    </table>
                    <p>Please try again or contact support if the problem persists.</p>
                    <p><a href="javascript:history.back()">Go Back</a> | <a href="/">Return to Home</a></p>
                </div>
            `;

            response.writePage(form);

        } catch (error) {
            log.error(LOG_PREFIX, `Error displaying payment failed page: ${error.message}`);
            throw error;
        }
    }

    function displayErrorPage(response, errorMessage, messageConfig) {
        try {
            log.debug(LOG_PREFIX, 'Rendering error page');

            const form = ui.createForm({
                title: 'Error'
            });

            const messageBanner = messageConfig ? createMessageBanner(messageConfig) : '';

            form.addField({
                id: 'custpage_error_message',
                type: ui.FieldType.INLINEHTML,
                label: 'Message'
            }).defaultValue = `
                <div style="padding: 20px; text-align: center;">
                    ${messageBanner}
                    <h1 style="color: red;">Error</h1>
                    <p>${errorMessage}</p>
                    <p><a href="/">Return to Home</a></p>
                </div>
            `;

            response.writePage(form);

        } catch (error) {
            log.error(LOG_PREFIX, `Error displaying error page: ${error.message}`);
            throw error;
        }
    }

    function displayMaintenancePage(response, messageConfig) {
        try {
            log.debug(LOG_PREFIX, 'Rendering maintenance page');
            log.debug(LOG_PREFIX, messageConfig ? `Maintenance message config: ${JSON.stringify(messageConfig)}` : 'No maintenance message config provided');

            const form = ui.createForm({
                title: 'System Maintenance'
            });

            // Normalize messageConfig to object format
            let normalizedConfig = {
                show: true,
                title: 'System Maintenance',
                body: 'We are currently performing scheduled maintenance. Please check back shortly.',
                endTime: null,
                contactEmail: 'support@deyaar.ae',
                contactPhone: 'phone number'
            };

            if (messageConfig) {
                if (typeof messageConfig === 'string') {
                    normalizedConfig.body = messageConfig;
                } else if (typeof messageConfig === 'object') {
                    normalizedConfig = {
                        show: true,
                        title: messageConfig.title || 'System Maintenance',
                        body: messageConfig.MAINTENANCE || messageConfig.body || messageConfig.message || 'We are currently performing scheduled maintenance. Please check back shortly.',
                        endTime: messageConfig.endTime || null,
                        contactEmail: messageConfig.contactEmail || 'support@deyaar.ae',
                        contactPhone: messageConfig.contactPhone || 'phone number'
                    };
                }
            }

            const countdownSection = createCountdownTimer(normalizedConfig.endTime);
            const title = escapeHtml(normalizedConfig.title);
            const body = escapeHtml(normalizedConfig.body);
            const contactEmail = escapeHtml(normalizedConfig.contactEmail);
            const contactPhone = escapeHtml(normalizedConfig.contactPhone);
            const currentYear = new Date().getFullYear();

            form.addField({
                id: 'custpage_maintenance_content',
                type: ui.FieldType.INLINEHTML,
                label: 'Maintenance Page'
            }).defaultValue = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Maintenance - Deyaar Payment Portal</title>
    <style>
        * { box-sizing: border-box; }
        @keyframes pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.05); } }
        @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
        @keyframes float { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-10px); } }
        .icon-wrapper { animation: pulse 2s infinite; }
        .status-dot { animation: btnk 1.5s infinite; }
        .floating { animation: float 3s ease-in-out infinite; }
    </style>
</head>
<body style="
    margin: 0;
    padding: 20px;
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
    font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, 'Helvetica Neue', Arial, sans-serif;
">
    <div id="maintenance-container" style="
        width: 100%;
        max-width: 520px;
        background: #ffffff;
        border-radius: 20px;
        box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
        overflow: hidden;
    ">
        <!-- Header Section -->
        <div style="
            background: linear-gradient(135deg, #0f3460 0%, #1a1a2e 100%);
            padding: 40px 30px;
            text-align: center;
            position: relative;
            overflow: hidden;
        ">
            <!-- Decorative Elements -->
            <div class="floating" style="
                position: absolute;
                top: -30px;
                right: -30px;
                width: 100px;
                height: 100px;
                background: rgba(255, 255, 255, 0.1);
                border-radius: 50%;
            "></div>
            <div class="floating" style="
                position: absolute;
                bottom: -20px;
                left: -20px;
                width: 60px;
                height: 60px;
                background: rgba(255, 255, 255, 0.05);
                border-radius: 50%;
                animation-delay: 1.5s;
            "></div>

            <!-- Icon -->
            <div class="icon-wrapper" style="
                width: 80px;
                height: 80px;
                margin: 0 auto 20px;
                background: rgba(255, 255, 255, 0.1);
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
            ">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" stroke="#FFC107" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
            </div>

            <!-- Title -->
            <h1 style="
                margin: 0;
                font-size: 26px;
                font-weight: 700;
                color: #ffffff;
                letter-spacing: -0.5px;
            ">${title}</h1>
        </div>

        <!-- Content Section -->
        <div style="padding: 40px 30px; text-align: center;">
            <!-- Status Badge -->
            <div style="
                display: inline-block;
                background: #FFF3CD;
                border: 1px solid #FFD93D;
                border-radius: 50px;
                padding: 8px 20px;
                margin-bottom: 24px;
            ">
                <span class="status-dot" style="
                    display: inline-block;
                    width: 8px;
                    height: 8px;
                    background: #FF6B6B;
                    border-radius: 50%;
                    margin-right: 8px;
                "></span>
                <span style="
                    font-size: 13px;
                    font-weight: 600;
                    color: #856404;
                    text-transform: uppercase;
                    letter-spacing: 1px;
                ">System Temporarily Unavailable</span>
            </div>

            <!-- Message -->
            <p style="
                margin: 0 0 30px 0;
                font-size: 15px;
                line-height: 1.7;
                color: #4a5568;
            ">${body}</p>

            ${countdownSection}

            <!-- Divider -->
            <div style="
                height: 1px;
                background: linear-gradient(90deg, transparent, #e2e8f0, transparent);
                margin: 30px 0;
            "></div>

            <!-- Contact Section -->
            <div style="margin-bottom: 24px;">
                <p style="
                    margin: 0 0 12px 0;
                    font-size: 13px;
                    color: #718096;
                    font-weight: 500;
                ">Need immediate assistance?</p>
                <div style="display: flex; justify-content: center; gap: 12px; flex-wrap: wrap;">
                    <a href="mailto:${contactEmail}" style="
                        display: inline-flex;
                        align-items: center;
                        gap: 6px;
                        color: #3182ce;
                        text-decoration: none;
                        font-size: 13px;
                        font-weight: 500;
                        padding: 8px 14px;
                        border-radius: 6px;
                        background: #EBF8FF;
                        transition: all 0.2s ease;
                    " onmouseover="this.style.background='#BEE3F8';" onmouseout="this.style.background='#EBF8FF';">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                            <polyline points="22,6 12,13 2,6"/>
                        </svg>
                        ${contactEmail}
                    </a>
                    <a href="tel:${contactPhone.replace(/\s/g, '')}" style="
                        display: inline-flex;
                        align-items: center;
                        gap: 6px;
                        color: #3182ce;
                        text-decoration: none;
                        font-size: 13px;
                        font-weight: 500;
                        padding: 8px 14px;
                        border-radius: 6px;
                        background: #EBF8FF;
                        transition: all 0.2s ease;
                    " onmouseover="this.style.background='#BEE3F8';" onmouseout="this.style.background='#EBF8FF';">
                        <svg width="14" height="14" viewBox="0 viewbox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                        </svg>
                        ${contactPhone}
                    </a>
                </div>
            </div>

            <!-- Home Button -->
            <a href="/" style="
                display: inline-flex;
                align-items: center;
                gap: 8px;
                background: linear-gradient(135deg, #0f3460 0%, #1a1a2e 100%);
                color: #ffffff;
                text-decoration: none;
                carding: 14px 28px;
                border-radius: 8px;
                font-size: 14px;
                font-weight: 600;
                transition: all 0.3s ease;
                box-shadow: 0 4px 15px rgba(15, 52, 96, 0.3);
            " onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 6px 20px rgba(15, 52, 96, 0.4)';" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 4px 15px rgba(15, 52,96, 0.3)';">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                    <polyline points="9 22 9 12 15 12 15 22"/>
                </svg>
                Return to Home
            </a>

            <!-- Footer -->
            <p style="
                margin: 30px 0 0 0;
                font-size: 11px;
                color: #a0aec0;
            ">© ${currentYear} Deyaar. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
            `;

            response.writePage(form);

        } catch (error) {
            log.error(LOG_PREFIX, `Error displaying maintenance page: ${error.message}`);
            throw error;
        }
    }

    function createCountdownTimer(endTime) {
        try {
            if (!endTime) {
                return '';
            }

            // Parse the end time (can be ISO string or timestamp)
            const endTimeMs = typeof endTime === 'string' ? new Date(endTime).getTime() : (typeof endTime === 'number' ? endTime : 0);

            if (isNaN(endTimeMs) || endTimeMs <= 0) {
                return '';
            }

            return `
                <div id="countdown-container" style="
                    background: linear-gradient(135deg, #FFF8E1 0%, #FFECB3 100%);
                    border: 2px solid #FFC107;
                    border-radius: 12px;
                    padding: 24px;
                    margin: 24px auto;
                    max-width: 400px;
                    box-shadow: 0 4px 12px rgba(255, 193, 7, 0.3);
                ">
                    <h4 style="
                        margin: 0 0 16px 0;
                        font-size: 14px;
                        font-weight: 600;
                        color: #F57F17;
                        text-transform: uppercase;
                        letter-spacing: 1px;
                    ">
                        ⏱️ Expected Resolution In
                    </h4>
                    <div id="countdown-timer" style="
                        font-size: 32px;
                        font-weight: 700;
                        color: #FF6F00;
                        font-variant-numeric: tabular-nums;
                        letter-spacing: 2px;
                    ">
                        --:--:--
                    </div>
                </div>

                <script>
                    (function() {
                        var endTime = ${endTimeMs};
                        var timerElement = document.getElementById('countdown-timer');
                        var container = document.getElementById('countdown-container');

                        function updateCountdown() {
                            var now = Date.now();
                            var distance = endTime - now;

                            if (distance < 0) {
                                timerElement.innerHTML = 'Resuming...';
                                container.style.borderColor = '#4CAF50';
                                container.style.background = 'linear-gradient(135deg, #E8F5E9 0%, #C8E6C9 100%)';
                                timerElement.style.color = '#2E7D32';
                                setTimeout(function() {
                                    window.location.reload();
                                }, 2000);
                                return;
                            }

                            var hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                            var minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
                            var seconds = Math.floor((distance % (1000 * 60)) / 1000);

                            timerElement.innerHTML =
                                String(hours).padStart(2, '0') + ':' +
                                String(minutes).padStart(2, '0') + ':' +
                                String(seconds).padStart(2, '0');
                        }

                        updateCountdown();
                        setInterval(updateCountdown, 1000);
                    })();
                </script>
            `;

        } catch (error) {
            log.error(LOG_PREFIX, `Error creating countdown timer: ${error.message}`);
            return '';
        }
    }

    function createMessageBanner(messageConfig) {
        try {
            if (!messageConfig || !messageConfig.show) {
                return '';
            }

            const title = messageConfig.title ? escapeHtml(messageConfig.title) : '';
            const body = messageConfig.body ? escapeHtml(messageConfig.body) : '';

            if (!title && !body) {
                return '';
            }

            return `
                <div style="
                    background: linear-gradient(135deg, #E8F4F8 0%, #D1E7F0 100%);
                    border-left: 5px solid #1976D2;
                    border-radius: 8px;
                    padding: 20px 24px;
                    margin: 20px 0;
                    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
                ">
                    ${title ? `
                        <h3 style="
                            margin: 0 0 ${body ? '12px' : '0'} 0;
                            font-size: 18px;
                            font-weight: 600;
                            color: #0D47A1;
                            letter-spacing: -0.2px;
                        ">${title}</h3>
                    ` : ''}
                    ${body ? `
                        <p style="
                            margin: 0;
                            font-size: 14px;
                            line-height: 1.6;
                            color: #1565C0;
                        ">${body}</p>
                    ` : ''}
                </div>
            `;

        } catch (error) {
            log.error(LOG_PREFIX, `Error creating message banner: ${error.message}`);
            return '';
        }
    }

    function getMessageForChannel(messageConfig, channel, displayType) {
        try {
            if (!messageConfig || !messageConfig.show) {
                return channel === 'restlet' ? null : '';
            }

            const title = messageConfig.title || '';
            const body = messageConfig.body || '';

            if (!title && !body) {
                return channel === 'restlet' ? null : '';
            }

            const type = displayType || 'banner';

            if (channel === 'restlet' || channel === 'api') {
                return {
                    title: title,
                    body: body,
                    show: true
                };
            }

            const safeTitle = escapeHtml(title);
            const safeBody = escapeHtml(body);

            switch (type) {
                case 'banner':
                    return `
                        <div style="
                            background: linear-gradient(135deg, #E8F4F8 0%, #D1E7F0 100%);
                            border-left: 5px solid #1976D2;
                            border-radius: 8px;
                            padding: 20px 24px;
                            margin: 20px 0;
                            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
                            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
                        ">
                            ${safeTitle ? `
                                <h3 style="
                                    margin: 0 0 ${safeBody ? '12px' : '0'} 0;
                                    font-size: 18px;
                                    font-weight: 600;
                                    color: #0D47A1;
                                    letter-spacing: -0.2px;
                                ">${safeTitle}</h3>
                            ` : ''}
                            ${safeBody ? `
                                <p style="
                                    margin: 0;
                                    font-size: 14px;
                                    line-height: 1.6;
                                    color: #1565C0;
                                ">${safeBody}</p>
                            ` : ''}
                        </div>
                    `;
  case 'badge':
      return `
          <span style="
              display: inline-block;
              background: #E3F2FD;
               background: linear-gradient(135deg, #E8F4F8 0%, #D1E7F0 100%);
               border-left: 5px solid #1976D2;
               border-radius: 8px;
               padding: 16px 20px;
               margin: 20px 0;
               box-shadow: 0 0.5px 8px rgba(0, 0, 0, 0.1);
              font-size: 14px;
              font-weight: 500;
          ">
              ${messageConfig.body}
          </span>
      `;


                case 'alert':
                    return `
                        <div style="background-color: #f8d7da; border: 1px solid #f5c6cb; color: #721c24; padding: 15px; margin-bottom: 20px; border-radius: 5px; text-align: left;">
                            ${safeTitle ? `<h3 style="margin: 0 0 10px 0; color: #721c24;">${safeTitle}</h3>` : ''}
                            ${safeBody ? `<p style="margin: 0; line-height: 1.5;">${safeBody}</p>` : ''}
                        </div>
                    `;

                case 'info':
                    return `
                        <div style="background-color: #d1ecf1; border: 1px solid #bee5eb; color: #0c5460; padding: 15px; margin-bottom: 20px; border-radius: 5px; text-align: left;">
                            ${safeTitle ? `<h3 style="margin: 0 0 10px 0; color: #0c5460;">${safeTitle}</h3>` : ''}
                            ${safeBody ? `<p style="margin: 0; line-height: 1;">${safeBody}</p>` : ''}
                        </div>
                    `;

                case 'success':
                    return `
                        <div style="background-color: #d4edda; border: 1px solid #c3e6cb; color: #155724; padding: 15px; margin-bottom: 20px; border-radius: 5px; text-align: left;">
                            ${safeTitle ? `<h3 style="margin: 0 0 10px 0; color: #155724;">${safeTitle}</h3>` : ''}
                            ${safeBody ? `<p style="margin: 0; line-height: 1.5;">${safeBody}</p>` : ''}
                        </div>
                    `;

                case 'inline':
                    return `
                        <div style="margin-bottom: 20px; text-align: left;">
                            ${safeTitle ? `<h3 style="margin: 0 0 10px 0; color: #333;">${safeTitle}</h3>` : ''}
                            ${safeBody ? `<p style="margin: 0; line-height: 1.5; color: #666;">${safeBody}</p>` : ''}
                        </div>
                    `;

                case 'modal':
                    return `
                        <div style="background-color: white; border: 2px solid #ddd; padding: 20px; margin: 20px auto; max-width: 600px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                            ${safeTitle ? `<h2 style="margin: 0 0 15px 0; color: #333; text-align: center;">${safeTitle}</h2>` : ''}
                            ${safeBody ? `<p style="margin: 0; line-height: 1.6; color: #666; text-align: center;">${safeBody}</p>` : ''}
                        </div>
                    `;

                default:
                    return `
                        <div style="background-color: #fff3cd; border: 1px solid #ffc107; color: #856404; padding: 15px; margin-bottom: 20px; border-radius: 5px; text-align: left;">
                            ${safeTitle ? `<h3 style="margin: 0 0 10px 0; color: #856404;">${safeTitle}</h3>` : ''}
                            ${safeBody ? `<p style="margin: 0; line-height: 1.5;">${safeBody}</p>` : ''}
                        </div>
                    `;
            }

        } catch (error) {
            log.error(LOG_PREFIX, `Error getting message for channel: ${error.message}`);
            return channel === 'restlet' ? null : '';
        }
    }

    function calculateTechFeeDisplay(baseAmount, percentage) {
        try {
            const base = parseFloat(baseAmount);
            const percent = parseFloat(percentage);

            if (isNaN(base) || isNaN(percent)) {
                throw new Error('Invalid amount or percentage');
            }

            const techFeeAmount = (base * percent) / 100;
            const totalAmount = base + techFeeAmount;

            return {
                baseAmount: base,
                techFeeAmount: techFeeAmount,
                totalAmount: totalAmount,
                formattedBase: `${base.toFixed(2)} AED`,
                formattedTechFee: `${techFeeAmount.toFixed(2)} AED (${percent}%)`,
                formattedTotal: `${totalAmount.toFixed(2)} AED`
            };

        } catch (error) {
            log.error(LOG_PREFIX, `Error calculating tech fee display: ${error.message}`);
            return {
                baseAmount: 0,
                techFeeAmount: 0,
                totalAmount: 0,
                formattedBase: '0.00 AED',
                formattedTechFee: '0.00 AED (0%)',
                formattedTotal: '0.00 AED'
            };
        }
    }

    function escapeHtml(text) {
        try {
            if (!text) {
                return '';
            }

            const map = {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#039;',
                '/': '&#x2F;'
            };

            return String(text).replace(/[&<>"'\/]/g, function(char) {
                return map[char];
            });

        } catch (error) {
            log.error(LOG_PREFIX, `Error escaping HTML: ${error.message}`);
            return String(text || '');
        }
    }

    function formatAmount(amounts) {
        try {
            if (amounts.techFee !== undefined) {
                return `${amounts.total.toFixed(2)} AED`;
            } else {
                return `${amounts.total.toFixed(2)} AED`;
            }
        } catch (error) {
            log.error(LOG_PREFIX, `Error formatting amount: ${error.message}`);
            return '0.00 AED';
        }
    }

    return {
        displaySuccessPage: displaySuccessPage,
        displayPaymentFailedPage: displayPaymentFailedPage,
        displayErrorPage: displayErrorPage,
        displayMaintenancePage: displayMaintenancePage,
        getMessageForChannel: getMessageForChannel,
        calculateTechFeeDisplay: calculateTechFeeDisplay
    };
});