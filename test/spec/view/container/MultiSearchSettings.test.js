Ext.Loader.syncRequire([
    'BasiGX.view.container.MultiSearchSettings',
    'BasiGX.view.form.field.MultiSearchCombo'
]);

describe('BasiGX.view.container.MultiSearchSettings', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.container.MultiSearchSettings).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var inst = Ext.create('BasiGX.view.container.MultiSearchSettings');
            expect(inst).to.be.a(BasiGX.view.container.MultiSearchSettings);
            // teardown
            inst.destroy();
        });
    });

    describe('Behaviour', function() {
        var testObjs;
        var mapComponentStub;
        var combo;
        var win;
        var roads;
        var rivers;

        /**
         * Creates a WMS tile layer which never loads any tile.
         *
         * @param {String} name The name of the layer.
         * @return {ol.layer.Tile} The layer.
         */
        function createWmsLayer(name) {
            return new ol.layer.Tile({
                name: name,
                source: new ol.source.TileWMS({
                    url: 'http://localhost/wms',
                    params: {LAYERS: 'ws:' + name},
                    tileLoadFunction: Ext.emptyFn
                })
            });
        }

        /**
         * Creates a window holding the settings container.
         *
         * @param {Object} cfg Additional config for the settings container.
         * @return {BasiGX.view.container.MultiSearchSettings} The settings.
         */
        function createSettings(cfg) {
            win = Ext.create('Ext.window.Window', {
                items: [Ext.apply({
                    xtype: 'basigx-container-multisearchsettings',
                    combo: combo
                }, cfg)]
            });
            win.show();
            return win.down('basigx-container-multisearchsettings');
        }

        beforeEach(function() {
            roads = createWmsLayer('roads');
            rivers = createWmsLayer('rivers');
            testObjs = TestUtil.setupTestObjects({
                mapOpts: {layers: [roads, rivers]}
            });
            mapComponentStub = sinon.stub(BasiGX.util.Map, 'getMapComponent')
                .returns(testObjs.mapComponent);
            combo = Ext.create('BasiGX.view.form.field.MultiSearchCombo', {
                maxFeatures: 25
            });
        });

        afterEach(function() {
            if (win && !win.destroyed) {
                win.destroy();
            }
            win = null;
            combo.destroy();
            mapComponentStub.restore();
            TestUtil.teardownTestObjects(testObjs);
        });

        it('initializes its fields from the configuration', function() {
            var settings = createSettings({
                limitToExtent: false,
                useGazetteerSearch: true,
                useObjectSearch: false
            });
            expect(settings.down('checkbox[name=limitcheckbox]').getValue())
                .to.be(false);
            expect(settings.down('checkbox[name=gazetteersearch]').getValue())
                .to.be(true);
            expect(settings.down('checkbox[name=objectsearch]').getValue())
                .to.be(false);
            expect(settings.down('numberfield[name=maxfeatures]').getValue())
                .to.be(25);
        });

        it('lists all search layers of the combo', function() {
            var settings = createSettings();
            var container = settings.down('fieldcontainer[name=objectlayers]');
            var boxes = container.query('checkbox');
            expect(boxes).to.have.length(2);
            expect(boxes[0].name).to.be('roads');
            expect(boxes[0].boxLabel).to.be('roads');
            expect(boxes[0].getValue()).to.be(true);
            expect(boxes[1].name).to.be('rivers');
        });

        it('disables the layer list if object search is unchecked', function() {
            var settings = createSettings();
            var container = settings.down('fieldcontainer[name=objectlayers]');
            settings.down('checkbox[name=objectsearch]').setValue(false);
            expect(container.isDisabled()).to.be(true);
            settings.down('checkbox[name=objectsearch]').setValue(true);
            expect(container.isDisabled()).to.be(false);
        });

        it('writes the settings back to the combo on save', function() {
            var refreshStub = sinon.stub(combo, 'refreshSearchResults');
            var settings = createSettings();
            settings.down('checkbox[name=limitcheckbox]').setValue(false);
            settings.down('checkbox[name=gazetteersearch]').setValue(false);
            settings.down('checkbox[name=objectsearch]').setValue(true);
            settings.down('numberfield[name=maxfeatures]').setValue(7);
            settings.down('checkbox[name=rivers]').setValue(false);

            var saveBtn = settings.down('toolbar button');
            saveBtn.handler.call(saveBtn, saveBtn);

            expect(combo.getLimitToBBox()).to.be(false);
            expect(combo.getGazetteerSearch()).to.be(false);
            expect(combo.getWfsSearch()).to.be(true);
            expect(combo.getMaxFeatures()).to.be(7);
            expect(combo.getConfiguredSearchLayers()).to.eql([roads]);
            expect(refreshStub.calledOnce).to.be(true);
            expect(win.isHidden() || win.destroyed).to.be(true);
            refreshStub.restore();
        });

        it('logs an error for unknown settings', function() {
            var refreshStub = sinon.stub(combo, 'refreshSearchResults');
            var logStub = sinon.stub(Ext.log, 'error');
            var settings = createSettings();
            settings.down('form').add({xtype: 'textfield', name: 'unknown'});
            settings.saveSettings(settings.down('toolbar button'));
            expect(logStub.calledWith(
                'Found setting for which no handler exists')).to.be(true);
            logStub.restore();
            refreshStub.restore();
        });
    });
});
