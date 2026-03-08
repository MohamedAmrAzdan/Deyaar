/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 * @NModuleScope SameAccount
 */
define(['N/ui/serverWidget','N/https', 'N/file', 'N/record', 'N/runtime', 'N/task', 'N/log', 'N/search','N/encode'],
    (ui,https, file, record, runtime, task, log, search, encode) => {

        function beforeLoad(context) {
            try {
                const POP_CONFIG = getPopConfiguration();

                var currentRecord = context.newRecord;
                var recId = currentRecord.id;
                var recType = currentRecord.type;

                const requestId = currentRecord.getValue({ fieldId: 'custrecord_az_cms_popdocs_requestid' });
                const FileId = currentRecord.getValue({ fieldId: 'custrecord_az_cms_popdocs_request_fileid' });
                const lastDate = currentRecord.getValue({ fieldId: 'custrecord_file_url_generation_time' });
                const diffMinutes =lastDate? (new Date() - lastDate) / (1000 * 60): 555;

                if(diffMinutes < 60 ) return;

                const accessFile = DCM_AccessFile(requestId, FileId, POP_CONFIG);

                if(accessFile.success){

                    const file1 = file.create({
                        name: accessFile.data.originalName.replaceAll(/ /g, '_') + Date.now(),
                        fileType:getContentType(accessFile.data.contentType),
                        folder: 15711478,
                        contents: encode.convert({
                            string: accessFile.data.base64,
                            inputEncoding: encode.Encoding.BASE_64,
                            outputEncoding: encode.Encoding.UTF_8
                        }),                });
                    log.debug('File Contents',accessFile.data.base64);
                    const fileId = file1.save();

                    log.debug('File Created', `File ID: ${fileId}, Name: ${file1.name}`);
                    const savedFile = file.load({ id: fileId });
                    const relativeUrl = savedFile.url;
                    log.debug('File URL', relativeUrl);
                    const currentRec = record.load({ type: recType, id: recId});
                    currentRec.setValue('custrecord_az_cms_popdocs_url',relativeUrl);
                    currentRec.setValue('custrecord_az_cms_popdoc_azure_url',accessFile.data.url  );
                    currentRec.setValue('custrecord_file_url_generation_time', new Date()  );
                    const Id = currentRec.save()
                }
            } catch (e) {
                log.debug('beforeLoad Error', e);
            }
        }
        function getPopConfiguration() {

            var filters = [['internalid', 'is', '1']];

            var columns = [
                'custrecord_az_cms_popconfig_admin_passwo'
                , 'custrecord_az_cms_popconfig_admin_userna'
                , 'custrecord_az_cms_popconfig_api_url'
                , 'custrecord_az_cms_popconfig_auth_passwor'
                , 'custrecord_az_cms_popconfig_auth_usernam'
                , 'custrecord_az_cms_popconfig_suitlet_url'
                , 'custrecord_az_cms_popconfig_captcha_secr'
            ];

            var searchResult = search.create({
                type: 'customrecord_az_cms_pop_configuration',
                filters: filters,
                columns: columns
            }).run().getRange({ start: 0, end: 1 })[0];

            if (!searchResult) return null;

            return {
                dcmAdminPassword: searchResult.getValue(columns[0]),
                dcmAdminUsername: searchResult.getValue(columns[1]),
                dcmApiBaseUrl: searchResult.getValue(columns[2]),
                dcmAuthPassword: searchResult.getValue(columns[3]),
                dcmAuthUsername: searchResult.getValue(columns[4]),
                suiteletUrl: searchResult.getValue(columns[5]),
                secretKeyRecaptcha: searchResult.getValue(columns[6])
            };
        }

        function DCM_Authenticate(POP_CONFIG) {
            try {
                const DCM_API_BASE_URL =POP_CONFIG.dcmApiBaseUrl;//'https://dcmportal-staging-dcmportal-ggbtbdhufnavdjec.uaenorth-01.azurewebsites.net/api';
                const DCM_AUTH_USERNAME = POP_CONFIG.dcmAuthUsername//'pgdcm';
                const DCM_AUTH_PASSWORD = POP_CONFIG.dcmAuthPassword;//'RERQJTIwMzA='; // Base64 encoded
                const DCM_ADMIN_USERNAME =POP_CONFIG.dcmAdminUsername; //'admin';
                const DCM_ADMIN_PASSWORD = POP_CONFIG.dcmAdminPassword;//'P@ssw0rd123';
                const url = DCM_API_BASE_URL + '/auth';
                const headers = {
                    'Content-Type': 'application/json',
                    'Authorization': 'Basic ' + encode.convert({
                        string: DCM_AUTH_USERNAME + ':' + DCM_AUTH_PASSWORD,
                        inputEncoding: encode.Encoding.UTF_8,
                        outputEncoding: encode.Encoding.BASE_64
                    })
                };
                const body = JSON.stringify({
                    username: DCM_ADMIN_USERNAME,
                    password: DCM_ADMIN_PASSWORD
                });

                const response = https.post({
                    url: url,
                    headers: headers,
                    body: body
                });

                log.debug('DCM Auth Response', {
                    code: response.code,
                    body: response.body
                });

                if (response.code === 200 || response.code === 201) {
                    const result = JSON.parse(response.body);
                    return {
                        success: true,
                        token: result.token || result.accessToken || result.access_token,
                        message: 'Authentication successful'
                    };
                } else {
                    return {
                        success: false,
                        token: null,
                        message: 'Authentication failed: ' + response.body
                    };
                }
            } catch (e) {
                log.debug('DCM_Authenticate Error', e);
                return {
                    success: false,
                    token: null,
                    message: 'Authentication error: ' + e.message
                };
            }
        }
        function getContentType(ext) {
            const map = {
                'pdf': file.Type.PDF,
                'PDF': file.Type.PDF,           // ✅ Add uppercase
                'PNGIMAGE': file.Type.PNGIMAGE, // ✅ Add this
                'JPGIMAGE': file.Type.JPGIMAGE, // ✅ Add this
                'jpg': file.Type.JPGIMAGE,
                'jpeg': file.Type.JPGIMAGE,
                'png': file.Type.PNGIMAGE,
                'gif': file.Type.GIFIMAGE,
                'doc': file.Type.WORD,
                'docx': file.Type.WORDX,
                'xls': file.Type.EXCEL,
                'xlsx': file.Type.EXCELOPENXML
            };
            return map[ext] || file.Type.PLAINTEXT;
        }

        function DCM_AccessFile(requestId, FileId, POP_CONFIG) {
            try {
                const DCM_API_BASE_URL = POP_CONFIG.dcmApiBaseUrl;//'https://dcmportal-staging-dcmportal-ggbtbdhufnavdjec.uaenorth-01.azurewebsites.net/api';

                // First, authenticate to get token
                const authResult = DCM_Authenticate(POP_CONFIG);
                if (!authResult.success) {
                    return {
                        success: false,
                        data: null,
                        message: 'Authentication failed: ' + authResult.message
                    };
                }

                const url = DCM_API_BASE_URL + '/requests/' + requestId +'/files/'+FileId+'/access?includeBase64=true';

                const headers = {
                    'Authorization': 'Bearer ' + authResult.token
                };


                log.debug('DCM Retrieve Request url', url)
                const response = https.post({
                    url: url,
                    headers: headers
                });

                log.debug('DCM Retrieve Request Response', JSON.parse(response.body));

                if (response.code === 200) {
                    const result = JSON.parse(response.body);
                    return {
                        success: true,
                        data: result,
                        message: 'Request retrieved successfully'
                    };
                } else {
                    return {
                        success: false,
                        data: null,
                        message: 'Request retrieval failed: ' + response.body
                    };
                }
            } catch (e) {
                log.debug('DCM_RetrieveRequest Error', e);
                return {
                    success: false,
                    data: null,
                    message: 'Request retrieval error: ' + e.message
                };
            }
        }


        return { beforeLoad };
    });
