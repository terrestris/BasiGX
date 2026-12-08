Ext.Loader.syncRequire(['BasiGX.view.form.CSW']);

describe('BasiGX.view.form.CSW', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.form.CSW).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var inst = Ext.create('BasiGX.view.form.CSW');
            expect(inst).to.be.a(BasiGX.view.form.CSW);
            // teardown
            inst.destroy();
        });
    });

    describe('Rendering', function() {
        var form = null;
        beforeEach(function() {
            form = Ext.create('BasiGX.view.form.CSW', {
                renderTo: Ext.getBody()
            });
        });
        afterEach(function() {
            if (form) {
                form.destroy();
                form = null;
            }
        });

        it('can be rendered', function() {
            expect(form).to.be.a(BasiGX.view.form.CSW);
        });
        it('id attribute looks as expected', function() {
            var gotId = form.getEl().id;
            expect(/^basigx-form-csw/.test(gotId)).to.be(true);
        });
        it('renders both a textfield and a combo by default', function() {
            var textfield = form.down('textfield[name="cswUrl"]');
            expect(textfield).to.be.ok();
            expect(textfield).to.be.an(Ext.form.field.Text);

            var combo = form.down('combo[name="cswUrlCombo"]');
            expect(combo).to.be.ok();
            expect(combo).to.be.an(Ext.form.field.ComboBox);
        });

        it('ensures only one of combo/textfield is visible', function() {
            var textfield = form.down('textfield[name="cswUrl"]');
            var combo = form.down('combo[name="cswUrlCombo"]');
            expect(textfield.isVisible()).to.not.be(combo.isVisible());
        });

        it('renders the textfield if no cswBaseUrls', function() {
            var textfield = form.down('textfield[name="cswUrl"]');
            var combo = form.down('combo[name="cswUrlCombo"]');
            expect(textfield.isVisible()).to.be(true);
            expect(combo.isVisible()).to.be(false);
        });

        it('renders the combo if some cswBaseUrls', function() {
            form.destroy();
            form = Ext.create('BasiGX.view.form.CSW', {
                renderTo: Ext.getBody(),
                cswBaseUrls: ['foo', 'fighter']
            });
            var textfield = form.down('textfield[name="cswUrl"]');
            var combo = form.down('combo[name="cswUrlCombo"]');
            expect(textfield.isVisible()).to.be(false);
            expect(combo.isVisible()).to.be(true);
        });

        it('can be configured with a default URL (textfield)', function() {
            form.destroy();
            form = Ext.create('BasiGX.view.form.CSW', {
                renderTo: Ext.getBody(),
                defaultUrl: 'Peter'
            });
            var textfield = form.down('textfield[name="cswUrl"]');
            expect(textfield.getValue()).to.be('Peter');
        });

        it('can be configured with a default URL (combo)', function() {
            form.destroy();
            form = Ext.create('BasiGX.view.form.CSW', {
                renderTo: Ext.getBody(),
                defaultUrl: 'Kalle'
            });
            var combo = form.down('combo[name="cswUrlCombo"]');
            expect(combo.getValue()).to.be('Kalle');
        });

    });

    describe('Behaviour', function() {
        var form = null;
        beforeEach(function() {
            form = Ext.create('BasiGX.view.form.CSW', {
                renderTo: Ext.getBody()
            });
        });
        afterEach(function() {
            if (form) {
                form.destroy();
                form = null;
            }
        });
        describe('fetches layers of a server', function() {
            var numExpectedLayers = 8;
            it('renders the buttons correctly', function(done) {
                Ext.Ajax.request({
                    url: '/resources/ows/csw-response.xml',
                    method: 'GET',
                    success: function(response) {
                        form.onGetRecordsSuccess(response);
                        window.setTimeout(function() {
                            var buttons = form.query('[name="fs-available-layers"]')[0].items;
                            expect(buttons.length).to.be(numExpectedLayers);
                            done();
                        }, 50);
                    }
                });
            });
        });


        describe('form can be resetted', function() {
            var selPrefix = '[name="fs-available-layers"] ';

            beforeEach(function(done) {
                if (!form) {
                    form = Ext.create('BasiGX.view.form.CSW', {
                        renderTo: Ext.getBody()
                    });
                }
                Ext.Ajax.request({
                    url: '/resources/ows/csw-response.xml',
                    method: 'GET',
                    success: function(response) {
                        form.onGetRecordsSuccess(response);
                        window.setTimeout(function() {
                            done();
                        }, 50);
                    }
                });
            });

            afterEach(function() {
                if (form) {
                    form.destroy();
                    form = null;
                }
            });

            it('removes buttons', function(done) {
                var buttons = form.query(selPrefix + 'button');
                expect(buttons.length > 0).to.be(true);
                form.down('[name="resetFormBtn"]').click();
                window.setTimeout(function() {
                    buttons = form.query(selPrefix + 'button');
                    expect(buttons.length).to.be(0);
                    done();
                }, 50);
            });

            it('resets entered URL to default', function(done) {
                var urlField = form.down('[name="cswUrl"]');
                expect(urlField.getValue()).to.be.ok();
                form.down('[name="resetFormBtn"]').click();
                window.setTimeout(function() {
                    urlField = form.down('[name="cswUrl"]');
                    expect(urlField.getValue()).to.be(form.getDefaultUrl());
                    done();
                }, 50);
            });
        });
    });

    describe('Methods', function() {
        var form = null;
        beforeEach(function() {
            form = Ext.create('BasiGX.view.form.CSW', {
                renderTo: Ext.getBody()
            });
        });
        afterEach(function() {
            if (form) {
                form.destroy();
                form = null;
            }
        });
        describe('responseStatusToErrorMsgKey', function() {
            it('returns a key for CORS status', function() {
                var exp = 'msgCorsMisconfiguration';
                expect(form.responseStatusToErrorMsgKey(0)).to.be(exp);
                expect(form.responseStatusToErrorMsgKey('0')).to.be(exp);
                expect(form.getViewModel().get(exp)).to.be.ok();
            });
            it('returns a key for unauthorized error status', function() {
                var exp = 'msgUnauthorized';
                expect(form.responseStatusToErrorMsgKey(401)).to.be(exp);
                expect(form.responseStatusToErrorMsgKey('401')).to.be(exp);
                expect(form.getViewModel().get(exp)).to.be.ok();
            });
            it('returns a key for forbidded error status', function() {
                var exp = 'msgForbidden';
                expect(form.responseStatusToErrorMsgKey(403)).to.be(exp);
                expect(form.responseStatusToErrorMsgKey('403')).to.be(exp);
                expect(form.getViewModel().get(exp)).to.be.ok();
            });
            it('returns a key for file not found error status', function() {
                var exp = 'msgFileNotFound';
                expect(form.responseStatusToErrorMsgKey(404)).to.be(exp);
                expect(form.responseStatusToErrorMsgKey('404')).to.be(exp);
                expect(form.getViewModel().get(exp)).to.be.ok();
            });
            it('returns a key for too many requests error status', function() {
                var exp = 'msgTooManyRequests';
                expect(form.responseStatusToErrorMsgKey(429)).to.be(exp);
                expect(form.responseStatusToErrorMsgKey('429')).to.be(exp);
                expect(form.getViewModel().get(exp)).to.be.ok();
            });
            it('returns a key for service unavailable error status', function() {
                var exp = 'msgServiceUnavailable';
                expect(form.responseStatusToErrorMsgKey(503)).to.be(exp);
                expect(form.responseStatusToErrorMsgKey('503')).to.be(exp);
                expect(form.getViewModel().get(exp)).to.be.ok();
            });
            it('returns a key for gateway timeout error status', function() {
                var exp = 'msgGatewayTimeOut';
                expect(form.responseStatusToErrorMsgKey(504)).to.be(exp);
                expect(form.responseStatusToErrorMsgKey('504')).to.be(exp);
                expect(form.getViewModel().get(exp)).to.be.ok();
            });
            it('returns null for unexpected status', function() {
                var exp = null;
                var checks = [
                    -1, 'humpty', false, NaN, [], {}, function() { }
                ];
                Ext.each(checks, function(check) {
                    expect(form.responseStatusToErrorMsgKey(check)).to.be(exp);
                    expect(form.responseStatusToErrorMsgKey('' + check)).to.be(exp);
                });
            });
        });
        describe('responseStatusToErrorMsgKey', function() {
            it('returns a generic key for client error status', function() {
                var exp = 'msgClientError';
                var checks = [
                    400, 410, 450, 465, 499
                ];
                Ext.each(checks, function(check) {
                    expect(form.responseStatusToErrorMsgKey(check)).to.be(exp);
                    expect(form.responseStatusToErrorMsgKey('' + check)).to.be(exp);
                    expect(form.getViewModel().get(exp)).to.be.ok();
                });
            });
        });
        describe('responseStatusToErrorMsgKey', function() {
            it('returns a generic key for server error status', function() {
                var exp = 'msgServerError';
                var checks = [
                    500, 510, 550, 565, 664, 799
                ];
                Ext.each(checks, function(check) {
                    expect(form.responseStatusToErrorMsgKey(check)).to.be(exp);
                    expect(form.responseStatusToErrorMsgKey('' + check)).to.be(exp);
                    expect(form.getViewModel().get(exp)).to.be.ok();
                });
            });
        });
    });

    describe('Requests and responses', function() {
        var CSW = 'https://csw.example.com/csw';
        var form;
        var warnStub;
        var ajaxStub;

        var SE_REPORT = '<?xml version="1.0" encoding="UTF-8"?>' +
            '<ServiceExceptionReport version="1.2.0">' +
            '<ServiceException>Broken query</ServiceException>' +
            '</ServiceExceptionReport>';

        /**
         * Returns a GetRecords response with the passed records.
         *
         * @param {String} records The csw:Record elements.
         * @return {String} The response.
         */
        function getRecordsResponse(records) {
            return '<?xml version="1.0" encoding="UTF-8"?>' +
                '<csw:GetRecordsResponse ' +
                'xmlns:csw="http://www.opengis.net/cat/csw/2.0.2" ' +
                'xmlns:dc="http://purl.org/dc/elements/1.1/">' +
                '<csw:SearchResults>' + records + '</csw:SearchResults>' +
                '</csw:GetRecordsResponse>';
        }

        /**
         * Creates the form, rendered to the body.
         *
         * @param {Object} cfg Additional config.
         */
        function createForm(cfg) {
            form = Ext.create('BasiGX.view.form.CSW', Ext.apply({
                renderTo: Ext.getBody(),
                defaultUrl: CSW
            }, cfg));
        }

        beforeEach(function() {
            warnStub = sinon.stub(BasiGX, 'warn');
            ajaxStub = sinon.stub(Ext.Ajax, 'request');
        });

        afterEach(function() {
            if (form) {
                form.destroy();
                form = null;
            }
            warnStub.restore();
            ajaxStub.restore();
        });

        describe('#requestGetRecords', function() {
            it('does nothing without a url', function() {
                createForm();
                form.down('textfield[name=cswUrl]').setValue('');
                form.requestGetRecords();
                expect(ajaxStub.called).to.be(false);
            });

            it('posts a GetRecords request with the search text', function() {
                createForm();
                form.down('textfield[name=searchtext]').setValue('rivers');
                form.requestGetRecords();
                var opts = ajaxStub.firstCall.args[0];
                expect(opts.url).to.be(CSW);
                expect(opts.method).to.be('POST');
                expect(opts.xmlData).to.contain('<csw:GetRecords');
                expect(opts.xmlData).to.contain(
                    '<Literal>%rivers%</Literal>'
                );
                expect(opts.useDefaultXhrHeader).to.be(false);
                expect(opts.disableCaching).to.be(true);
                expect(opts.success).to.be(form.onGetRecordsSuccess);
                expect(opts.failure).to.be(form.onGetRecordsFailure);
                expect(opts.scope).to.be(form);
            });

            it('respects ajaxProxy and cswBaseUrls', function() {
                createForm({
                    ajaxProxy: 'https://proxy.example.com/?url=',
                    cswBaseUrls: [CSW, 'https://other.example.com/csw'],
                    additionalRequestParams: {timeout: 1234}
                });
                form.requestGetRecords();
                var opts = ajaxStub.firstCall.args[0];
                expect(opts.url).to.be('https://proxy.example.com/?url=' + CSW);
                expect(opts.timeout).to.be(1234);
            });

            it('removes previously found services', function() {
                createForm();
                form.fillAvailableLayersFieldset([{url: CSW, name: 'a'}]);
                form.requestGetRecords();
                var fs = form.down('[name=fs-available-layers]');
                expect(fs.items.getCount()).to.be(0);
            });

            it('is triggered by ENTER in the search field', function() {
                createForm();
                var reqSpy = sinon.spy(form, 'requestGetRecords');
                var field = form.down('textfield[name=searchtext]');
                var evt = {
                    ENTER: 13,
                    getKey: function() {
                        return this.key;
                    },
                    preventDefault: sinon.spy()
                };
                evt.key = 65;
                field.fireEvent('specialkey', field, evt);
                expect(reqSpy.called).to.be(false);
                evt.key = 13;
                field.fireEvent('specialkey', field, evt);
                expect(reqSpy.callCount).to.be(1);
                expect(evt.preventDefault.callCount).to.be(1);
                reqSpy.restore();
            });

            it('is triggered by the request button', function() {
                createForm();
                form.lastErrorMsgKey = 'msgForbidden';
                var btn = form.down('button[name=requestLayersBtn]');
                btn.handler.call(btn, btn);
                expect(form.lastErrorMsgKey).to.be(null);
                expect(ajaxStub.callCount).to.be(1);
            });
        });

        describe('#onGetRecordsSuccess', function() {
            it('creates buttons for WMS records', function() {
                createForm();
                form.onGetRecordsSuccess({responseText: getRecordsResponse(
                    '<csw:Record><dc:title>Rivers</dc:title>' +
                    '<dc:description>All rivers</dc:description>' +
                    '<dc:URI protocol="OGC:WMS" name="rivers">' +
                    'https://wms.example.com/wms</dc:URI></csw:Record>' +
                    '<csw:Record>' +
                    '<dc:URI protocol="OGC:WMS-1.3.0-http-get-map" ' +
                    'name="lakes">https://wms.example.com/lakes</dc:URI>' +
                    '</csw:Record>' +
                    '<csw:Record><dc:title>WFS only</dc:title>' +
                    '<dc:URI protocol="OGC:WFS" name="x">' +
                    'https://wfs.example.com</dc:URI></csw:Record>' +
                    '<csw:Record><dc:title>No URI</dc:title></csw:Record>'
                )});
                var fs = form.down('[name=fs-available-layers]');
                expect(fs.isVisible()).to.be(true);
                var buttons = fs.query('button');
                expect(buttons.length).to.be(2);
                expect(buttons[0].getText()).to.be('Rivers');
                expect(buttons[0].layer).to.eql({
                    url: 'https://wms.example.com/wms',
                    name: 'rivers',
                    title: 'Rivers',
                    description: 'All rivers'
                });
                // falls back to the name
                expect(buttons[1].getText()).to.be('lakes');
                expect(warnStub.called).to.be(false);
            });

            it('warns if no WMS was found', function() {
                createForm();
                form.onGetRecordsSuccess({
                    responseText: getRecordsResponse('')
                });
                expect(warnStub.firstCall.args[0]).to.be(
                    form.getViewModel().get('errorNoServiceFound')
                );
            });

            it('treats exception reports as failure', function() {
                createForm();
                var failStub = sinon.stub(form, 'onGetRecordsFailure');
                var response = {status: 200, responseText: SE_REPORT};
                form.onGetRecordsSuccess(response);
                expect(failStub.calledWith(response)).to.be(true);
                failStub.restore();
            });

            it('warns if the response cannot be parsed', function() {
                createForm();
                var parseStub = sinon.stub(
                    window.DOMParser.prototype, 'parseFromString'
                ).throws(new Error('broken'));
                form.onGetRecordsSuccess({responseText: 'foo'});
                parseStub.restore();
                expect(warnStub.firstCall.args[0]).to.be(
                    form.getViewModel().get('errorCouldntParseResponse')
                );
            });
        });

        describe('#onGetRecordsFailure', function() {
            it('warns with exception details', function() {
                createForm();
                form.onGetRecordsFailure({
                    status: 200,
                    responseText: SE_REPORT
                });
                expect(form.lastErrorMsgKey).to.be('msgServiceException');
                var msg = warnStub.firstCall.args[0];
                var vm = form.getViewModel();
                expect(msg).to.contain(vm.get('errorRequestFailed'));
                expect(msg).to.contain(vm.get('msgServiceException'));
                expect(msg).to.contain('<ul><li>Broken query</li></ul>');
            });

            it('detects timeouts and http errors', function() {
                createForm();
                form.onGetRecordsFailure({status: 0, timedout: true});
                expect(form.lastErrorMsgKey).to.be('msgRequestTimedOut');
                form.onGetRecordsFailure({status: 404});
                expect(form.lastErrorMsgKey).to.be('msgFileNotFound');
                expect(warnStub.secondCall.args[0]).to.contain(
                    form.getViewModel().get('msgFileNotFound')
                );
            });

            it('handles unparseable exception reports', function() {
                createForm();
                var parseStub = sinon.stub(
                    window.DOMParser.prototype, 'parseFromString'
                ).throws(new Error('broken'));
                var logStub = sinon.stub(Ext.Logger, 'warn');
                var details = form.exceptionDetailsFromReport(SE_REPORT);
                parseStub.restore();
                logStub.restore();
                expect(details).to.eql([]);
                expect(logStub.callCount).to.be(1);
            });

            it('detects exception reports', function() {
                createForm();
                expect(form.isServiceExceptionReport('')).to.be(false);
                expect(form.isServiceExceptionReport('<csw:foo/>'))
                    .to.be(false);
                expect(form.isServiceExceptionReport(SE_REPORT)).to.be(true);
            });
        });

        describe('#getWmsLayer', function() {
            var capsStub;

            beforeEach(function() {
                capsStub = sinon.stub(
                    BasiGX.view.form.AddWms.prototype, 'requestGetCapabilities'
                );
            });

            afterEach(function() {
                capsStub.restore();
            });

            it('opens an AddWms form for the clicked service', function() {
                createForm();
                form.fillAvailableLayersFieldset([
                    {url: 'https://wms.example.com/a', name: 'a'},
                    {url: 'https://wms.example.com/b', name: 'b'}
                ]);
                var buttons = form.query('[name=fs-available-layers] button');
                buttons[0].handler.call(buttons[0], buttons[0]);
                var addWms = form.down('basigx-form-addwms');
                expect(addWms).to.be.ok();
                expect(addWms.isVisible()).to.be(true);
                expect(addWms.getDefaultUrl()).to.be(
                    'https://wms.example.com/a'
                );
                expect(capsStub.callCount).to.be(1);

                buttons[1].handler.call(buttons[1], buttons[1]);
                expect(form.query('basigx-form-addwms').length).to.be(1);
                expect(addWms.getDefaultUrl()).to.be(
                    'https://wms.example.com/b'
                );
                expect(addWms.down('textfield[name=url]').getValue()).to.be(
                    'https://wms.example.com/b'
                );
                expect(capsStub.callCount).to.be(2);

                // a reset of the state hides the AddWms form again
                form.resetState();
                expect(addWms.isVisible()).to.be(false);
                expect(form.down('[name=fs-available-layers]').isVisible())
                    .to.be(false);
            });
        });
    });
});
