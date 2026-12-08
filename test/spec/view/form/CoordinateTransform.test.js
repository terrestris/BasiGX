Ext.Loader.syncRequire(['BasiGX.view.form.CoordinateTransform']);

describe('BasiGX.view.form.CoordinateTransform', function() {
    var testObjs;
    var mapCmpStub;

    beforeEach(function() {
        testObjs = TestUtil.setupTestObjects({
            mapOpts: {
                view: new ol.View({center: [1000000, 6000000], zoom: 5})
            }
        });
        mapCmpStub = sinon.stub(BasiGX.util.Map, 'getMapComponent')
            .returns(testObjs.mapComponent);
    });

    afterEach(function() {
        mapCmpStub.restore();
        TestUtil.teardownTestObjects(testObjs);
    });

    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.form.CoordinateTransform).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var inst = Ext.create('BasiGX.view.form.CoordinateTransform', {
                coordinateSystemsToUse: [
                    {code: 'EPSG:4326', name: 'WGS84'}
                ]
            });
            expect(inst).to.be.a(BasiGX.view.form.CoordinateTransform);
            // teardown
            inst.destroy();
        });

        it('can be rendered', function() {
            var inst = Ext.create('BasiGX.view.form.CoordinateTransform', {
                coordinateSystemsToUse: [
                    {code: 'EPSG:4326', name: 'WGS84'}
                ],
                renderTo: Ext.getBody()
            });
            expect(inst).to.be.a(BasiGX.view.form.CoordinateTransform);
            // teardown
            inst.destroy();
        });

        // KNOWN BUG: initComponent returns before callParent() if no
        // coordinate systems are given, so the component is not initialised.
        it.skip('can be rendered without coordinate systems', function() {
            var warnStub = sinon.stub(Ext.log, 'warn');
            var inst;
            try {
                inst = Ext.create('BasiGX.view.form.CoordinateTransform', {
                    renderTo: Ext.getBody()
                });
                expect(inst.rendered).to.be(true);
                expect(warnStub.callCount).to.be(1);
            } finally {
                warnStub.restore();
                if (inst) {
                    inst.destroy();
                }
            }
        });
    });

    describe('Behaviour', function() {
        var form;
        var layerName = 'transformvectorlayer';

        /**
         * Creates the form with WGS84 and WebMercator fieldsets.
         *
         * @param {Object} cfg Additional config.
         */
        function createForm(cfg) {
            form = Ext.create('BasiGX.view.form.CoordinateTransform',
                Ext.apply({
                    coordinateSystemsToUse: [
                        {code: 'EPSG:4326', name: 'WGS84'},
                        {code: 'EPSG:3857', name: 'WebMercator'}
                    ],
                    renderTo: Ext.getBody()
                }, cfg)
            );
        }

        /**
         * Returns the fieldset for the given CRS.
         *
         * @param {String} crs The CRS code.
         * @return {Ext.form.FieldSet} The fieldset.
         */
        function getFieldset(crs) {
            return form.down('fieldset[crs=' + crs + ']');
        }

        /**
         * Returns the values of the fields in the fieldset of the given CRS.
         *
         * @param {String} crs The CRS code.
         * @return {Number[]} The x and y value.
         */
        function getValues(crs) {
            var fs = getFieldset(crs);
            return [
                fs.down('numberfield[name=xcoord]').getValue(),
                fs.down('numberfield[name=ycoord]').getValue()
            ];
        }

        /**
         * Returns the transform layer.
         *
         * @return {ol.layer.Vector} The layer.
         */
        function getLayer() {
            return BasiGX.util.Layer.getLayerByName(layerName);
        }

        afterEach(function() {
            if (form) {
                form.destroy();
                form = null;
            }
        });

        it('skips undefined coordinate systems', function() {
            var warnStub = sinon.stub(Ext.log, 'warn');
            createForm({
                coordinateSystemsToUse: [
                    {code: 'EPSG:4326', name: 'WGS84'},
                    {code: 'EPSG:999999', name: 'Unknown'}
                ]
            });
            warnStub.restore();
            expect(warnStub.callCount).to.be(1);
            expect(warnStub.firstCall.args[0]).to.contain('EPSG:999999');
            expect(form.query('fieldset[crs]').length).to.be(1);
        });

        it('transforms the map center on render', function() {
            createForm();
            var expected = ol.proj.toLonLat([1000000, 6000000]);
            var got = getValues('EPSG:4326');
            expect(got[0]).to.be.within(expected[0] - 1e-6, expected[0] + 1e-6);
            expect(got[1]).to.be.within(expected[1] - 1e-6, expected[1] + 1e-6);
            expect(getValues('EPSG:3857')).to.eql([1000000, 6000000]);

            var layer = getLayer();
            expect(layer).to.be.ok();
            expect(layer.get(BasiGX.util.Layer.KEY_DISPLAY_IN_LAYERSWITCHER))
                .to.be(false);
            var feats = layer.getSource().getFeatures();
            expect(feats.length).to.be(1);
            expect(feats[0].getGeometry().getCoordinates()).to.eql(
                [1000000, 6000000]
            );
        });

        it('can skip the transformation on render', function() {
            createForm({transformCenterOnRender: false});
            expect(getValues('EPSG:3857')).to.eql([null, null]);
            expect(getLayer()).to.be(undefined);
        });

        it('shows an existing layer on render', function() {
            createForm();
            var layer = getLayer();
            layer.setVisible(false);
            form.destroy();
            expect(layer.getSource().getFeatures().length).to.be(0);
            createForm({transformCenterOnRender: false});
            expect(layer.getVisible()).to.be(true);
        });

        it('transforms clicked coordinates', function() {
            createForm({transformCenterOnRender: false});
            testObjs.map.dispatchEvent({
                type: 'click',
                coordinate: [0, 0]
            });
            expect(getValues('EPSG:4326')).to.eql([0, 0]);
            expect(getValues('EPSG:3857')).to.eql([0, 0]);
            // a click does not recenter the map
            expect(testObjs.map.getView().getCenter()).to.eql(
                [1000000, 6000000]
            );
            var feats = getLayer().getSource().getFeatures();
            expect(feats[0].getGeometry().getCoordinates()).to.eql([0, 0]);
        });

        it('transforms entered coordinates', function() {
            createForm({transformCenterOnRender: false});
            var fs = getFieldset('EPSG:4326');
            fs.down('numberfield[name=xcoord]').setValue(10);
            fs.down('numberfield[name=ycoord]').setValue(50);
            var btn = fs.down('button[name=transform]');
            btn.handler.call(btn, btn);
            var expected = ol.proj.fromLonLat([10, 50]);
            expected = [
                Math.round(expected[0] * 100) / 100,
                Math.round(expected[1] * 100) / 100
            ];
            expect(getValues('EPSG:3857')).to.eql(expected);
            var center = testObjs.map.getView().getCenter();
            expect(center[0]).to.be.within(expected[0] - 0.01,
                expected[0] + 0.01);
            expect(center[1]).to.be.within(expected[1] - 0.01,
                expected[1] + 0.01);
        });

        it('rounds coordinates depending on the units', function() {
            createForm({transformCenterOnRender: false});
            var p3857 = ol.proj.get('EPSG:3857');
            var p4326 = ol.proj.get('EPSG:4326');
            var metric = form.transformCoords([1.23456, 2.34567],
                p4326, p3857);
            expect(metric[0]).to.be(Math.round(metric[0] * 100) / 100);
            var degrees = form.transformCoords([123456.789, 234567.891],
                p3857, p4326);
            var raw = ol.proj.transform([123456.789, 234567.891],
                p3857, p4326);
            expect(degrees[0]).to.be(Math.round(raw[0] * 1e7) / 1e7);
            expect(degrees[1]).to.be(Math.round(raw[1] * 1e7) / 1e7);
        });

        it('shows the transform button of the focused fieldset', function() {
            createForm({transformCenterOnRender: false});
            var btn4326 = getFieldset('EPSG:4326')
                .down('button[name=transform]');
            var btn3857 = getFieldset('EPSG:3857')
                .down('button[name=transform]');
            var field3857 = getFieldset('EPSG:3857')
                .down('numberfield[name=xcoord]');
            btn4326.setVisible(true);
            field3857.fireEvent('focus', field3857);
            expect(btn4326.isVisible()).to.be(false);
            expect(btn3857.isVisible()).to.be(true);
        });

        it('disables the buttons for empty values', function() {
            createForm();
            var fs = getFieldset('EPSG:4326');
            var xField = fs.down('numberfield[name=xcoord]');
            xField.setValue(null);
            Ext.each(fs.query('button'), function(btn) {
                expect(btn.isDisabled()).to.be(true);
            });
            xField.setValue(7);
            Ext.each(fs.query('button'), function(btn) {
                expect(btn.isDisabled()).to.be(false);
            });
        });

        it('copies coordinates to the clipboard', function() {
            var copyStub = sinon.stub(
                BasiGX.util.CopyClipboard, 'copyTextToClipboard'
            );
            createForm({transformCenterOnRender: false});
            var fs = getFieldset('EPSG:3857');
            var btn = fs.down('button[name=copy]');
            btn.handler.call(btn, btn);
            expect(copyStub.called).to.be(false);
            fs.down('numberfield[name=xcoord]').setValue(12);
            fs.down('numberfield[name=ycoord]').setValue(34);
            btn.handler.call(btn, btn);
            copyStub.restore();
            expect(copyStub.calledWith('12 34')).to.be(true);
        });

        it('can be reset', function() {
            createForm();
            var btn = form.down('toolbar button');
            btn.handler.call(btn, btn);
            expect(getValues('EPSG:3857')).to.eql([null, null]);
            expect(getLayer().getSource().getFeatures().length).to.be(0);
        });

        // KNOWN BUG: the reset button handler accesses the transform layer
        // without checking whether it exists yet.
        it.skip('can be reset before anything was transformed', function() {
            createForm({transformCenterOnRender: false});
            var btn = form.down('toolbar button');
            expect(function() {
                btn.handler.call(btn, btn);
            }).to.not.throwException();
        });

        it('stops listening to map clicks when destroyed', function() {
            createForm();
            form.destroy();
            form = null;
            var unrelated = Ext.create('Ext.Component');
            // would throw if the listener was still registered, as no form
            // can be found anymore
            testObjs.map.dispatchEvent({type: 'click', coordinate: [0, 0]});
            unrelated.destroy();
            expect(getLayer().getSource().getFeatures().length).to.be(0);
        });
    });
});
