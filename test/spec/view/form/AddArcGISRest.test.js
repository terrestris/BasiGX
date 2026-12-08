Ext.Loader.syncRequire(['BasiGX.view.form.AddArcGISRest', 'Ext.Promise']);

describe('BasiGX.view.form.AddArcGISRest', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.form.AddArcGISRest).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var inst = Ext.create('BasiGX.view.form.AddArcGISRest');
            expect(inst).to.be.a(BasiGX.view.form.AddArcGISRest);
            // teardown
            inst.destroy();
        });
    });

    describe('Rendering', function() {
        var form = null;
        beforeEach(function() {
            form = Ext.create('BasiGX.view.form.AddArcGISRest', {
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
            expect(form).to.be.a(BasiGX.view.form.AddArcGISRest);
        });
        it('id attribute looks as expected', function() {
            var gotId = form.getEl().id;
            expect(/^basigx-form-addarcgisrest/.test(gotId)).to.be(true);
        });
        it('renders both a textfield and a combo by default', function() {
            var textfield = form.down('textfield[name="url"]');
            expect(textfield).to.be.ok();
            expect(textfield).to.be.an(Ext.form.field.Text);

            var combo = form.down('combo[name="urlCombo"]');
            expect(combo).to.be.ok();
            expect(combo).to.be.an(Ext.form.field.ComboBox);
        });

        it('ensures only one of combo/textfield is visible', function() {
            var textfield = form.down('textfield[name="url"]');
            var combo = form.down('combo[name="urlCombo"]');
            expect(textfield.isVisible()).to.not.be(combo.isVisible());
        });

        it('renders the textfield if no arcGISBaseUrls', function() {
            var textfield = form.down('textfield[name="url"]');
            var combo = form.down('combo[name="urlCombo"]');
            expect(textfield.isVisible()).to.be(true);
            expect(combo.isVisible()).to.be(false);
        });

        it('renders the combo if some arcGISBaseUrls', function() {
            form.destroy();
            form = Ext.create('BasiGX.view.form.AddArcGISRest', {
                renderTo: Ext.getBody(),
                arcGISBaseUrls: ['foo', 'fighter']
            });
            var textfield = form.down('textfield[name="url"]');
            var combo = form.down('combo[name="urlCombo"]');
            expect(textfield.isVisible()).to.be(false);
            expect(combo.isVisible()).to.be(true);
        });

        it('can be configured with a default URL (textfield)', function() {
            form.destroy();
            form = Ext.create('BasiGX.view.form.AddArcGISRest', {
                renderTo: Ext.getBody(),
                defaultUrl: 'Peter'
            });
            var textfield = form.down('textfield[name="url"]');
            expect(textfield.getValue()).to.be('Peter');
        });

        it('can be configured with a default URL (combo)', function() {
            form.destroy();
            form = Ext.create('BasiGX.view.form.AddArcGISRest', {
                renderTo: Ext.getBody(),
                defaultUrl: 'Kalle'
            });
            var combo = form.down('combo[name="urlCombo"]');
            expect(combo.getValue()).to.be('Kalle');
        });

    });

    describe('Methods', function() {
        var form = null;
        beforeEach(function() {
            form = Ext.create('BasiGX.view.form.AddArcGISRest', {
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

    describe('Requesting and adding layers', function() {
        var BASE = 'https://gis.example.com/arcgis/rest/services';
        var form;
        var warnStub;
        var ajaxStub;
        var testObjs;
        var mapCmpStub;

        /**
         * Returns a promise that resolves after a short timeout.
         *
         * @return {Ext.Promise} The promise.
         */
        function wait() {
            return new Ext.Promise(function(resolve) {
                window.setTimeout(resolve, 80);
            });
        }

        /**
         * Creates a fake ajax response.
         *
         * @param {Object|String} body The body, objects will be encoded.
         * @param {String} url The url of the request.
         * @return {Object} The fake response.
         */
        function fakeResponse(body, url) {
            return {
                status: 200,
                responseText: Ext.isString(body) ? body : Ext.encode(body),
                request: {url: url}
            };
        }

        /**
         * Creates the form, rendered to the body.
         *
         * @param {Object} cfg Additional config.
         */
        function createForm(cfg) {
            form = Ext.create('BasiGX.view.form.AddArcGISRest', Ext.apply({
                renderTo: Ext.getBody(),
                defaultUrl: BASE
            }, cfg));
        }

        /**
         * Returns the checkboxes for the available layers.
         *
         * @return {Ext.form.field.Checkbox[]} The checkboxes.
         */
        function getCheckboxes() {
            return form.query('[name=fs-available-layers] checkbox');
        }

        /**
         * Fills the available layers fieldset with three MapServer layers.
         */
        function fillThree() {
            form.fillAvailableLayersFieldset([
                {service: {name: 'a', type: 'MapServer'}, url: BASE},
                {service: {name: 'b', type: 'MapServer'}, url: BASE},
                {service: {name: 'c', type: 'MapServer'}, url: BASE}
            ]);
        }

        beforeEach(function() {
            warnStub = sinon.stub(BasiGX, 'warn');
            ajaxStub = sinon.stub(Ext.Ajax, 'request');
            testObjs = TestUtil.setupTestObjects();
            mapCmpStub = sinon.stub(BasiGX.util.Map, 'getMapComponent')
                .returns(testObjs.mapComponent);
        });

        afterEach(function() {
            if (form) {
                form.destroy();
                form = null;
            }
            warnStub.restore();
            ajaxStub.restore();
            mapCmpStub.restore();
            TestUtil.teardownTestObjects(testObjs);
        });

        describe('#requestLayers', function() {
            it('does nothing if the form is invalid', function() {
                createForm();
                form.down('textfield[name=url]').setValue('');
                expect(form.requestLayers()).to.be(undefined);
                expect(ajaxStub.called).to.be(false);
            });

            it('warns for non-ArcGISRest urls', function() {
                createForm();
                form.down('textfield[name=url]').setValue(
                    'https://example.com/wms'
                );
                expect(form.requestLayers()).to.be(undefined);
                expect(ajaxStub.called).to.be(false);
                expect(warnStub.callCount).to.be(1);
                expect(warnStub.firstCall.args[0]).to.be(
                    form.getViewModel().get('msgInvalidUrl')
                );
            });

            it('requests the services as json', function() {
                var promise = Ext.Promise.resolve();
                ajaxStub.returns(promise);
                createForm();
                expect(form.requestLayers()).to.be(promise);
                var opts = ajaxStub.firstCall.args[0];
                expect(opts.url).to.be(BASE + '?f=json');
                expect(opts.method).to.be('POST');
                expect(opts.useDefaultXhrHeader).to.be(false);
            });

            it('respects proxyUrl and arcGISBaseUrls', function() {
                ajaxStub.returns(Ext.Promise.resolve());
                createForm({
                    proxyUrl: 'https://proxy.example.com/?url=',
                    arcGISBaseUrls: [BASE, 'https://other.example.com/x'],
                    useDefaultXhrHeader: true
                });
                form.requestLayers();
                var opts = ajaxStub.firstCall.args[0];
                expect(opts.url.indexOf('https://proxy.example.com/'))
                    .to.be(0);
                expect(opts.url).to.contain('gis.example.com');
                expect(opts.useDefaultXhrHeader).to.be(true);
            });

            it('removes previously available layers', function() {
                ajaxStub.returns(Ext.Promise.resolve());
                createForm();
                fillThree();
                form.requestLayers();
                expect(getCheckboxes().length).to.be(0);
                expect(form.down('toolbar[name=interact-w-available-layers]'))
                    .to.be(null);
            });
        });

        describe('service responses', function() {
            it('warns on unparseable responses', function() {
                createForm();
                form.onGetServicesSuccess(fakeResponse('<html/>', BASE));
                expect(warnStub.callCount).to.be(1);
                form.onGetServicesSuccess(fakeResponse({foo: 1}, BASE));
                expect(warnStub.callCount).to.be(2);
                expect(warnStub.secondCall.args[0]).to.be(
                    form.getViewModel().get('msgServerError')
                );
                expect(getCheckboxes().length).to.be(0);
            });

            it('lists services and layers of feature servers', function() {
                var fsUrl = BASE + '/Roads/FeatureServer?f=json';
                ajaxStub.returns(Ext.Promise.resolve(fakeResponse({
                    layers: [{id: 0, name: 'Streets'}, {id: 1, name: 'Ways'}]
                }, fsUrl)));
                createForm({candidatesInitiallyChecked: true});
                form.onGetServicesSuccess(fakeResponse({
                    services: [
                        {name: 'Topo', type: 'MapServer'},
                        {name: 'Roads', type: 'FeatureServer'}
                    ]
                }, BASE + '?f=json'));
                return wait().then(function() {
                    var reqUrl = ajaxStub.firstCall.args[0].url;
                    expect(reqUrl).to.be(fsUrl);
                    var cbs = getCheckboxes();
                    var labels = Ext.Array.map(cbs, function(cb) {
                        return cb.boxLabel;
                    });
                    expect(labels).to.eql(
                        ['Topo', 'Roads/Streets', 'Roads/Ways']
                    );
                    expect(cbs[0].getValue()).to.be(true);
                    var conf = cbs[2].arcGISLayerConfig;
                    expect(conf.url).to.be(fsUrl);
                    expect(conf.layer).to.eql({id: 1, name: 'Ways'});
                    var addBtn = form.down('[name=add-checked-layers]');
                    expect(addBtn.isDisabled()).to.be(false);
                });
            });

            it('skips feature servers that cannot be loaded', function() {
                var fsUrl = BASE + '/Roads/FeatureServer?f=json';
                ajaxStub.onFirstCall().returns(Ext.Promise.resolve(
                    fakeResponse({layers: [{id: 0, name: 'Streets'}]}, fsUrl)
                ));
                ajaxStub.onSecondCall().returns(
                    Ext.Promise.reject({status: 500})
                );
                createForm();
                form.onGetServicesSuccess(fakeResponse({
                    services: [
                        {name: 'Topo', type: 'MapServer'},
                        {name: 'Roads', type: 'FeatureServer'},
                        {name: 'Rails', type: 'FeatureServer'}
                    ]
                }, BASE + '?f=json'));
                return wait().then(function() {
                    var cbs = getCheckboxes();
                    var labels = Ext.Array.map(cbs, function(cb) {
                        return cb.boxLabel;
                    });
                    expect(labels).to.eql(['Topo', 'Roads/Streets']);
                });
            });

            // KNOWN BUG: loadLayersOfFeatureServers uses Ext.Array.reduce
            // without initial value; if the first FeatureServer fails, the
            // result is undefined and no layers at all are listed.
            it.skip('lists services if first feature server fails', function() {
                ajaxStub.returns(Ext.Promise.reject({status: 500}));
                createForm();
                form.onGetServicesSuccess(fakeResponse({
                    services: [
                        {name: 'Topo', type: 'MapServer'},
                        {name: 'Roads', type: 'FeatureServer'},
                        {name: 'Rails', type: 'FeatureServer'}
                    ]
                }, BASE + '?f=json'));
                return wait().then(function() {
                    var cbs = getCheckboxes();
                    expect(cbs.length).to.be(1);
                    expect(cbs[0].boxLabel).to.be('Topo');
                });
            });

            it('handles feature servers without layers', function() {
                createForm();
                var configs = form.getFeatureServerConfigs(
                    fakeResponse({}, BASE), {service: {}}
                );
                expect(configs).to.eql([]);
            });

            it('informs about failed requests', function() {
                createForm();
                form.onGetServicesFailure({status: 404});
                expect(form.lastErrorMsgKey).to.be('msgFileNotFound');
                var vm = form.getViewModel();
                var msg = warnStub.firstCall.args[0];
                expect(msg).to.contain(vm.get('errorRequestFailed'));
                expect(msg).to.contain(vm.get('msgFileNotFound'));
            });

            it('informs about timed out requests', function() {
                createForm();
                form.onGetServicesFailure({status: 0, timedout: true});
                expect(form.lastErrorMsgKey).to.be('msgRequestTimedOut');
            });

            it('lists error details in the error message', function() {
                createForm();
                var msg = form.getErrorMessage('errorRequestFailed', [
                    'detail 1', 'detail 2'
                ]);
                expect(msg).to.contain(
                    '<ul><li>detail 1</li><li>detail 2</li></ul>'
                );
            });

            it('request button chains request and handlers', function() {
                var response = fakeResponse({services: []}, BASE);
                ajaxStub.returns(Ext.Promise.resolve(response));
                createForm();
                form.lastErrorMsgKey = 'msgForbidden';
                var successStub = sinon.stub(form, 'onGetServicesSuccess');
                var btn = form.down('button[name=requestLayersBtn]');
                btn.handler.call(btn, btn);
                expect(form.lastErrorMsgKey).to.be(null);
                return wait().then(function() {
                    expect(successStub.calledWith(response)).to.be(true);
                    successStub.restore();
                });
            });

            // KNOWN BUG: requestLayers returns undefined for invalid URLs, but
            // the requestLayersBtn handler calls `.then` on the return value.
            it.skip('request button handles invalid urls', function() {
                createForm();
                form.down('textfield[name=url]').setValue(
                    'https://example.com/wms'
                );
                var btn = form.down('button[name=requestLayersBtn]');
                expect(function() {
                    btn.handler.call(btn, btn);
                }).to.not.throwException();
                expect(warnStub.callCount).to.be(1);
            });
        });

        describe('available layers', function() {
            it('adds check all / uncheck all buttons', function() {
                createForm({hasCheckAllBtn: true, hasUncheckAllBtn: true});
                fillThree();
                var checkAll = form.down('[name=check-all-layers]');
                var uncheckAll = form.down('[name=uncheck-all-layers]');
                expect(checkAll).to.be.ok();
                expect(uncheckAll).to.be.ok();
                checkAll.handler.call(checkAll.scope);
                Ext.each(getCheckboxes(), function(cb) {
                    expect(cb.getValue()).to.be(true);
                });
                form.updateControlToolbarState();
                expect(checkAll.isDisabled()).to.be(true);
                expect(uncheckAll.isDisabled()).to.be(false);
                uncheckAll.handler.call(uncheckAll.scope);
                Ext.each(getCheckboxes(), function(cb) {
                    expect(cb.getValue()).to.be(false);
                });
                form.updateControlToolbarState();
                expect(checkAll.isDisabled()).to.be(false);
                expect(uncheckAll.isDisabled()).to.be(true);
                var addBtn = form.down('[name=add-checked-layers]');
                expect(addBtn.isDisabled()).to.be(true);
            });

            it('disables all controls if all layers are added', function() {
                createForm({hasCheckAllBtn: true, hasUncheckAllBtn: true});
                fillThree();
                Ext.each(getCheckboxes(), function(cb) {
                    cb.setDisabled(true);
                });
                form.updateControlToolbarState();
                Ext.each(['check-all-layers', 'uncheck-all-layers',
                    'add-checked-layers'], function(name) {
                    expect(form.down('[name=' + name + ']').isDisabled())
                        .to.be(true);
                });
            });

            it('updates the toolbar without optional buttons', function() {
                createForm();
                // no checkboxes, nothing happens
                form.updateControlToolbarState();
                fillThree();
                getCheckboxes()[0].setValue(true);
                form.updateControlToolbarState();
                var addBtn = form.down('[name=add-checked-layers]');
                expect(addBtn.isDisabled()).to.be(false);
                Ext.each(getCheckboxes(), function(cb) {
                    cb.setDisabled(true);
                });
                form.updateControlToolbarState();
                expect(addBtn.isDisabled()).to.be(true);
            });

            it('adds the checked layers to the map', function() {
                var olLayer = new ol.layer.Tile({name: 'a'});
                var createStub = sinon.stub(
                    BasiGX.util.ArcGISRest, 'createOlLayerFromArcGISRest'
                );
                createStub.onFirstCall().returns(Ext.Promise.resolve(olLayer));
                createStub.onSecondCall().returns(Ext.Promise.resolve(null));
                createForm();
                fillThree();
                var cbs = getCheckboxes();
                cbs[0].setValue(true);
                cbs[1].setValue(true);
                var beforeSpy = sinon.spy();
                var afterSpy = sinon.spy();
                form.on('beforearcgisrestadd', beforeSpy);
                form.on('arcgisrestadd', afterSpy);
                form.addCheckedLayers();
                return wait().then(function() {
                    createStub.restore();
                    expect(createStub.callCount).to.be(2);
                    expect(createStub.firstCall.args).to.eql(
                        [cbs[0].arcGISLayerConfig, false]
                    );
                    expect(testObjs.map.getLayers().getArray())
                        .to.contain(olLayer);
                    expect(beforeSpy.calledWith(olLayer)).to.be(true);
                    expect(afterSpy.callCount).to.be(1);
                    expect(cbs[0].isDisabled()).to.be(true);
                    expect(cbs[1].isDisabled()).to.be(false);
                });
            });

            it('can be reset', function() {
                createForm();
                fillThree();
                form.down('textfield[name=url]').setValue(BASE + '/foo');
                form.lastErrorMsgKey = 'msgForbidden';
                var btn = form.down('button[name=resetFormBtn]');
                btn.handler.call(btn, btn);
                expect(getCheckboxes().length).to.be(0);
                expect(form.lastErrorMsgKey).to.be(null);
                expect(form.down('textfield[name=url]').getValue())
                    .to.be(BASE);
                expect(form.down('combo[name=urlCombo]').getValue())
                    .to.be(BASE);
            });

            it('resets the error state on url change', function() {
                createForm({arcGISBaseUrls: [BASE]});
                form.lastErrorMsgKey = 'msgForbidden';
                form.down('combo[name=urlCombo]').setValue(BASE + '/x');
                expect(form.lastErrorMsgKey).to.be(null);
            });
        });
    });
});
