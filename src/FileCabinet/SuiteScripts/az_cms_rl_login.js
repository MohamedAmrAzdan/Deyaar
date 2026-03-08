

/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
 define(['N/search','N/crypto','N/record', 'N/encode','N/crypto/random'], function(search,crypto,record,encode,random) {

        const _post=(context)=> {
            try {
                const email = context.email;
                const password = context.password;
                const language = context.language;
                let response={};
               if (!email || !password || !language) {
                  log.debug('error_post', 'Missing parameters');
                  response = {
                      errorMessage: 'Missing parameters',
                      status: 400
                  };
              }else{
                var originalString = 'Hello, World!';
                var key = 'mysecretkey'; // Your custom key
                
                // Encrypt
                var encryptedString = xorEncryptDecrypt(password, key);
                log.debug('Encrypted String', encryptedString);
                
                // Decrypt
                var decryptedString = xorEncryptDecrypt(encryptedString, key);
                log.debug('Decrypted String', decryptedString);
                    const customer = searchCustomer(email,password);
                    if(customer){
                      const customerId = customer.id;
                      const customerName = (customer.name).split(' ')[0];
                      const customerType = customer.type==1 ? 'Owner' : 'Tenant';
                       response ={
                              status:200,
                              CustomerID: customerId,
                              firstName: customerName,
                              fullName:customer.name,
                              UserType: customerType,
                       }

                      }else{
                              response =  {
                                  errorMessage: 'Invalid credentials',
                                  status: 401
                              };
                      }                 
                    }
                   return JSON.stringify(response);
    
                
            } catch (error_post) {
                log.debug('error_post',error_post);
                  response ={
                    errorMessage: 'Internal server error',
                    status: 500
                };
                 return JSON.stringify(response);
            }
        }
        function xorEncryptDecrypt(inputString, key) {
            let output = '';
            for (let i = 0; i < inputString.length; i++) {
                // Perform XOR operation between each character and the key character
                output += String.fromCharCode(inputString.charCodeAt(i) ^ key.charCodeAt(i % 10 ));
            }
            return output;
        }
        const searchCustomer=(customerEmail,customerPassword)=>{
            try {
                const myCustomer = search.create({
                    type: 'customer',
                    filters:[
                    ['isinactive','is',false],'and',
                    ['email','is',customerEmail],'and',
                    ['custentity_az_cms_portalpassword','is',customerPassword]
                    ],
                    columns:['companyname','custentity_az_cms_primarycustomertype']
                }).run().getRange(0,1)[0];
                log.debug('customerEmail',customerEmail)
                log.debug('customerPassword',customerPassword)
    
                log.debug('myCustomer',myCustomer)
                if(myCustomer){
                    return{
                        id:myCustomer.id,
                        name:myCustomer.getValue('companyname'),
                        type:myCustomer.getValue('custentity_az_cms_primarycustomertype')
                    }
                }else{
                    return false;
                }
    
            } catch (errorSearchCustomer) {
                log.debug('errorSearchCustomer',errorSearchCustomer)
            }
        }
        //fDP/PULPJZTrPbzawoqfltBszUeL8X9oDAP5Bb/4yL1dAuvYA9HZD9uNzQrzi/CQ
        // function encrypt(stringToEncrypt) {

        //     let skey = crypto.createSecretKey({
        //         secret: "custsecret_az_cms_password_encryption_secret_key",
        //         encoding: encode.Encoding.HEX,
        //     });
        

        //     // Set up cipher
        //     let cipher = crypto.createCipher({
        //         algorithm: crypto.EncryptionAlg.AES,
        //         key: skey,
        //        // iv:'0A5AA48DBA6E897593C8DE91C97CBB51'

        //     });
        //     log.debug('cipher',cipher)

        //     //Add string as input
        //     cipher.update({ input: stringToEncrypt,inputEncoding: encode.Encoding.UTF_8,
        //     });
            
        //     log.debug('cipher',cipher)

        //     //Encrpyt string
        //     const cipherout = cipher.final({
        //         outputEncoding: encode.Encoding.HEX,
        //     });
        //     cipherout.iv
        //     log.debug('cipherout',cipherout.iv)

        //     //Pass "cipherout" data to decrypt string
        //     //decrypt(cipherout);
        // }
          
        return {
            post: _post,
        }
    });