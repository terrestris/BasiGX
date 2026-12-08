Ext.Loader.syncRequire([
    'BasiGX.view.window.PreviewWindow',
    'BasiGX.view.combo.ScaleCombo',
    'BasiGX.view.grid.FeatureGrid'
]);

describe('BasiGX.view.window.PreviewWindow', function() {
    var win;
    var otherWindows;

    /**
     * Returns all windows that were opened besides the preview window.
     *
     * @return {Ext.window.Window[]} The windows.
     */
    function getOtherWindows() {
        return Ext.Array.filter(Ext.ComponentQuery.query('window'),
            function(w) {
                return w !== win && otherWindows.indexOf(w) === -1;
            }
        );
    }

    beforeEach(function() {
        otherWindows = Ext.ComponentQuery.query('window');
    });

    afterEach(function() {
        Ext.each(getOtherWindows(), function(w) {
            w.destroy();
        });
        if (win) {
            win.destroy();
            win = null;
        }
    });

    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.window.PreviewWindow).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            win = Ext.create('BasiGX.view.window.PreviewWindow');
            expect(win).to.be.a(BasiGX.view.window.PreviewWindow);
        });

        it('can be shown', function() {
            win = Ext.create('BasiGX.view.window.PreviewWindow');
            win.show();
            expect(win.isVisible()).to.be(true);
        });
    });

    describe('Initialisation', function() {
        it('creates a map with the configured view', function() {
            win = Ext.create('BasiGX.view.window.PreviewWindow', {
                center: [1, 2],
                zoom: 5,
                projection: 'EPSG:4326'
            });
            var mapCmp = win.down('gx_component_map');
            expect(mapCmp.getMap()).to.be(win.map);
            var view = win.map.getView();
            expect(view.getCenter()).to.eql([1, 2]);
            expect(view.getZoom()).to.be(5);
            expect(view.getProjection().getCode()).to.be('EPSG:4326');
            var combo = win.down('basigx-combo-scale');
            expect(combo).to.be.ok();
            expect(combo.map).to.be(win.map);
        });

        it('adds a zoom to data extent control', function() {
            win = Ext.create('BasiGX.view.window.PreviewWindow', {
                dataExtent: [[0, 0], [10, 20]]
            });
            var controls = win.map.getControls().getArray();
            expect(controls.length).to.be(4);
            expect(controls).to.contain(win.extentControl);
            expect(win.extentControl.extent).to.eql([0, 0, 10, 20]);
        });

        it('has no data extent control without data extent', function() {
            win = Ext.create('BasiGX.view.window.PreviewWindow', {
                dataExtent: null
            });
            expect(win.extentControl).to.be(undefined);
            expect(win.map.getControls().getLength()).to.be(3);
        });
    });

    describe('Methods', function() {
        var layer;
        var layerConfig;

        beforeEach(function() {
            win = Ext.create('BasiGX.view.window.PreviewWindow');
            layer = new ol.layer.Tile({
                source: new ol.source.TileWMS({
                    url: 'https://wms.example.com/wms',
                    params: {LAYERS: 'roads'}
                })
            });
            layerConfig = {
                source: {
                    url: '/geoserver/wms',
                    layerNames: 'roads'
                }
            };
        });

        it('replaces the layer of the map', function() {
            win.map.addLayer(new ol.layer.Tile());
            win.setLayer(layer, layerConfig);
            expect(win.map.getLayers().getArray()).to.eql([layer]);
            expect(win.layer).to.be(layer);
            expect(win.layerConfig).to.be(layerConfig);
        });

        it('replaces the data extent control', function() {
            var oldControl = win.extentControl;
            win.setDataExtent([[5, 5], [6, 7]]);
            var controls = win.map.getControls().getArray();
            expect(controls).to.not.contain(oldControl);
            expect(controls).to.contain(win.extentControl);
            expect(win.extentControl.extent).to.eql([5, 5, 6, 7]);
        });

        it('does not show a legend without layer config', function() {
            win.showLegend();
            expect(getOtherWindows().length).to.be(0);
        });

        it('shows the legend of a relative url', function() {
            win.setTitle('My layer');
            win.setLayer(layer, layerConfig);
            win.showLegend();
            var legendWins = getOtherWindows();
            expect(legendWins.length).to.be(1);
            expect(legendWins[0].getTitle()).to.be('Legend');
            var html = legendWins[0].getEl().dom.innerHTML;
            expect(html).to.contain('alt="My layer"');
            expect(html).to.contain(
                'src="' + window.origin + '/geoserver/wms?'
            );
            expect(html).to.contain('request=GetLegendGraphic');
            expect(html).to.contain('layer=roads');
        });

        it('shows the legend of an absolute url', function() {
            layerConfig.source.url = 'https://wms.example.com/wms';
            win.setLayer(layer, layerConfig);
            win.showLegend();
            var html = getOtherWindows()[0].getEl().dom.innerHTML;
            expect(html).to.contain('src="https://wms.example.com/wms?');
        });

        it('shows the legend via the legend button', function() {
            win.setLayer(layer, layerConfig);
            win.show();
            var btn = win.getEl().dom.querySelector('.basigx-show-legend button');
            expect(btn.title).to.be('Show Legend');
            btn.click();
            expect(getOtherWindows().length).to.be(1);
        });

        describe('#mapClicked', function() {
            var ajaxStub;
            var mapCmpStub;
            var featureCollection;

            beforeEach(function() {
                featureCollection = {
                    type: 'FeatureCollection',
                    features: []
                };
                ajaxStub = sinon.stub(Ext.Ajax, 'request')
                    .callsFake(function(opts) {
                        opts.success({
                            responseText: Ext.encode(featureCollection)
                        });
                    });
                mapCmpStub = sinon.stub(BasiGX.util.Map, 'getMapComponent')
                    .returns(win.down('gx_component_map'));
                win.setLayer(layer, layerConfig);
                win.show();
            });

            afterEach(function() {
                ajaxStub.restore();
                mapCmpStub.restore();
            });

            it('requests the feature info of the click', function() {
                win.mapClicked({coordinate: [10, 20]});
                var url = ajaxStub.firstCall.args[0].url;
                expect(url.indexOf('https://wms.example.com/wms?')).to.be(0);
                expect(url).to.contain('REQUEST=GetFeatureInfo');
                expect(url).to.contain('INFO_FORMAT=application%2Fjson');
                expect(url).to.contain('FEATURE_COUNT=100');
                expect(url).to.contain('QUERY_LAYERS=roads');
                expect(getOtherWindows().length).to.be(0);
            });

            it('shows found features in a grid', function() {
                featureCollection.features.push({
                    type: 'Feature',
                    geometry: {type: 'Point', coordinates: [10, 20]},
                    properties: {name: 'A road'}
                });
                win.setTitle('Preview');
                win.map.dispatchEvent({
                    type: 'singleclick',
                    coordinate: [10, 20]
                });
                var gridWins = getOtherWindows();
                expect(gridWins.length).to.be(1);
                expect(gridWins[0].getTitle()).to.be('Preview');
                var featureGrid = gridWins[0].down('basigx-grid-featuregrid');
                var features = featureGrid.getLayer().getSource()
                    .getFeatures();
                expect(features.length).to.be(1);
                expect(features[0].get('name')).to.be('A road');
                // the grid has no title, so no visible header
                var header = gridWins[0].down('grid').getHeader();
                expect(header && header.isVisible()).to.not.be.ok();
            });
        });
    });
});
