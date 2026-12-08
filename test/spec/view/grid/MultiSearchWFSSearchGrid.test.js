Ext.Loader.syncRequire([
    'BasiGX.view.grid.MultiSearchWFSSearchGrid',
    'BasiGX.view.form.field.MultiSearchCombo'
]);

describe('BasiGX.view.grid.MultiSearchWFSSearchGrid', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.grid.MultiSearchWFSSearchGrid).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var testObjs = TestUtil.setupTestObjects();
            var mapStub = sinon.stub(BasiGX.util.Map, 'getMapComponent')
                .returns(testObjs.mapComponent);
            var inst = Ext.create('BasiGX.view.grid.MultiSearchWFSSearchGrid');
            expect(inst).to.be.a(BasiGX.view.grid.MultiSearchWFSSearchGrid);
            // teardown
            inst.destroy();
            mapStub.restore();
            TestUtil.teardownTestObjects(testObjs);
        });
    });

    describe('Behaviour', function() {
        var testObjs;
        var mapComponentStub;
        var logStub;
        var div;
        var grid;
        var combo;
        var roads;
        var rivers;
        var plain;

        /**
         * Creates a WMS tile layer which never loads any tile.
         *
         * @param {String} name The name of the layer.
         * @param {String} layers The LAYERS parameter.
         * @return {ol.layer.Tile} The layer.
         */
        function createWmsLayer(name, layers) {
            return new ol.layer.Tile({
                name: name,
                source: new ol.source.TileWMS({
                    url: 'http://localhost/wms',
                    params: {LAYERS: layers},
                    tileLoadFunction: Ext.emptyFn
                })
            });
        }

        /**
         * Creates the grid and its combo.
         *
         * @param {Object} gridCfg Additional grid configuration.
         * @param {Object} comboCfg Additional combo configuration.
         */
        function createGrid(gridCfg, comboCfg) {
            combo = Ext.create('BasiGX.view.form.field.MultiSearchCombo',
                Ext.apply({
                    wfsServerUrl: 'http://localhost/wfs',
                    wfsPrefix: 'prefix'
                }, comboCfg));
            grid = Ext.create('BasiGX.view.grid.MultiSearchWFSSearchGrid',
                Ext.apply({renderTo: div}, gridCfg));
            grid.setCombo(combo);
            grid.setSearchTerm('Main');
        }

        /**
         * Replaces the listener the grid registered for the given event with
         * a sinon stub.
         *
         * @param {String} eventName The name of the event.
         * @param {String} method The name of the method registered as listener.
         * @return {Function} The stub now listening to the event.
         */
        function replaceListener(eventName, method) {
            var stub = sinon.stub();
            grid.un(eventName, grid[method]);
            expect(grid.hasListener(eventName.toLowerCase())).to.be(false);
            grid.on(eventName, stub);
            return stub;
        }

        /**
         * Returns a promise resolving after the given time.
         *
         * @param {Number} ms The time to wait.
         * @return {Ext.Promise} The promise.
         */
        function wait(ms) {
            return new Ext.Promise(function(resolve) {
                window.setTimeout(resolve, ms);
            });
        }

        /**
         * Creates a GeoJSON feature object.
         *
         * @param {String} id The feature id.
         * @param {Object} props The properties.
         * @return {Object} The GeoJSON feature.
         */
        function geoJson(id, props) {
            return {
                type: 'Feature',
                id: id,
                geometry: {type: 'Point', coordinates: [7, 50]},
                properties: props
            };
        }

        beforeEach(function() {
            roads = createWmsLayer('roads', 'ws:roads');
            rivers = createWmsLayer('rivers', 'ws:rivers');
            plain = createWmsLayer('plain', 'plain');
            testObjs = TestUtil.setupTestObjects({
                mapOpts: {
                    layers: [roads, rivers, plain],
                    view: new ol.View({center: [0, 0], zoom: 4})
                }
            });
            mapComponentStub = sinon.stub(BasiGX.util.Map, 'getMapComponent')
                .returns(testObjs.mapComponent);
            logStub = sinon.stub(Ext.log, 'error');
            div = TestUtil.setupTestDiv();
        });

        afterEach(function() {
            if (grid) {
                grid.destroy();
                grid = null;
            }
            if (combo) {
                combo.destroy();
                combo = null;
            }
            logStub.restore();
            mapComponentStub.restore();
            TestUtil.teardownTestDiv(div);
            TestUtil.teardownTestObjects(testObjs);
        });

        describe('#initComponent / #onBoxReady', function() {
            it('adds result and highlight layers to the map', function() {
                createGrid();
                var layers = testObjs.map.getLayers().getArray();
                expect(grid.getMap()).to.be(testObjs.map);
                expect(layers).to.contain(grid.searchResultVectorLayer);
                expect(layers).to.contain(grid.getLayer());
                var key = BasiGX.util.Layer.KEY_DISPLAY_IN_LAYERSWITCHER;
                expect(grid.searchResultVectorLayer.get(key)).to.be(false);
                expect(grid.getLayer().get(key)).to.be(false);
                expect(grid.getStore()).to.be.a(GeoExt.data.store.Features);
                expect(grid.getStore().getGroupField()).to.be('featuretype');
            });

            it('keeps configured layers', function() {
                var resultLayer = new ol.layer.Vector({
                    source: new ol.source.Vector({features: new ol.Collection()})
                });
                var layer = new ol.layer.Vector({source: new ol.source.Vector()});
                createGrid({searchResultVectorLayer: resultLayer, layer: layer});
                expect(grid.searchResultVectorLayer).to.be(resultLayer);
                expect(grid.getLayer()).to.be(layer);
                var layers = testObjs.map.getLayers().getArray();
                expect(layers).not.to.contain(resultLayer);
                expect(layers).not.to.contain(layer);
            });

            it('renders the display field with a tooltip', function() {
                createGrid();
                var renderer = grid.getColumns()[0].renderer;
                expect(renderer('Main Street')).to.be(
                    '<span data-qtip="Main Street">Main Street</span>');
            });

            it('toggles the item listeners on hide and show', function() {
                createGrid();
                expect(grid.hasListener('itemclick')).to.be(true);
                grid.hide();
                expect(grid.hasListener('itemclick')).to.be(false);
                grid.show();
                expect(grid.hasListener('itemmouseenter')).to.be(true);
            });
        });

        describe('#describeFeatureTypes', function() {
            var ajaxStub;
            var getFeaturesStub;

            beforeEach(function() {
                ajaxStub = sinon.stub(Ext.Ajax, 'request');
                createGrid();
                getFeaturesStub = replaceListener(
                    'describeFeatureTypeResponse', 'getFeatures');
                combo.setConfiguredSearchLayers([
                    roads, rivers, plain,
                    createWmsLayer('other', 'other:x'),
                    new ol.layer.Tile({source: new ol.source.XYZ({
                        tileLoadFunction: Ext.emptyFn
                    })})
                ]);
            });

            afterEach(function() {
                ajaxStub.restore();
            });

            it('requests one DescribeFeatureType per workspace', function() {
                ajaxStub.returns(Ext.Promise.resolve({responseText: '{}'}));
                grid.searchResultVectorLayer.getSource().addFeature(
                    new ol.Feature());

                grid.describeFeatureTypes('Main', combo);

                expect(grid.getSearchTerm()).to.be('Main');
                expect(grid.getCombo()).to.be(combo);
                expect(grid.searchResultVectorLayer.getSource().getFeatures())
                    .to.have.length(0);
                expect(ajaxStub.callCount).to.be(3);
                var typeNames = Ext.Array.map(ajaxStub.args, function(args) {
                    expect(args[0].url).to.be('http://localhost/wfs');
                    expect(args[0].method).to.be('GET');
                    expect(args[0].params.REQUEST).to.be('DescribeFeatureType');
                    return args[0].params.TYPENAME;
                });
                expect(typeNames).to.contain('ws:roads,ws:rivers');
                expect(typeNames).to.contain('plain');
                expect(typeNames).to.contain('other:x');
            });

            it('fires the parsed responses', function() {
                ajaxStub.onCall(0).returns(Ext.Promise.resolve({
                    responseText: '{"targetPrefix": "ws"}'
                }));
                ajaxStub.onCall(1).returns(Ext.Promise.resolve({
                    responseText: {targetPrefix: 'other'}
                }));
                ajaxStub.onCall(2).returns(Ext.Promise.resolve({
                    responseText: 'no json'
                }));
                var spy = sinon.spy();
                grid.on('describeFeatureTypeResponse', spy);

                grid.describeFeatureTypes('Main', combo);

                return wait(20).then(function() {
                    expect(spy.calledOnce).to.be(true);
                    expect(spy.firstCall.args[0]).to.eql([
                        {targetPrefix: 'ws'},
                        {targetPrefix: 'other'}
                    ]);
                    expect(getFeaturesStub.calledOnce).to.be(true);
                    expect(logStub.called).to.be(true);
                    expect(grid.loadMask && grid.loadMask.isVisible())
                        .not.to.be(true);
                });
            });

            it('logs unparseable responses', function() {
                ajaxStub.returns(Ext.Promise.resolve({responseText: 42}));
                grid.describeFeatureTypes('Main', combo);
                return wait(20).then(function() {
                    expect(logStub.calledWith('Error! Could not parse ' +
                        'describe featuretype response!')).to.be(true);
                    expect(getFeaturesStub.firstCall.args[0]).to.eql([]);
                });
            });

            it('logs failed requests', function() {
                ajaxStub.returns(Ext.Promise.reject({status: 500}));
                grid.describeFeatureTypes('Main', combo);
                return wait(20).then(function() {
                    expect(getFeaturesStub.called).to.be(false);
                    expect(logStub.calledWith(
                        'Error on describe featuretype request:',
                        {status: 500})).to.be(true);
                });
            });
        });

        describe('#getFeatures', function() {
            var ajaxStub;
            var showStub;
            var dft = [{
                targetPrefix: 'ws',
                featureTypes: [{
                    typeName: 'roads',
                    properties: [{name: 'name', type: 'xsd:string'}]
                }]
            }, {
                targetPrefix: 'ws',
                featureTypes: [{
                    typeName: 'rivers',
                    properties: [{name: 'label', type: 'xsd:string'}]
                }]
            }];

            beforeEach(function() {
                ajaxStub = sinon.stub(Ext.Ajax, 'request');
                createGrid({}, {limitToBBox: false});
                showStub = replaceListener(
                    'getFeatureResponse', 'showSearchResults');
            });

            afterEach(function() {
                ajaxStub.restore();
            });

            it('posts a GetFeature per response and merges the results',
                function() {
                    var f1 = geoJson('roads.1', {name: 'Main Street'});
                    var f2 = geoJson('rivers.1', {label: 'Main'});
                    ajaxStub.onCall(0).returns(Ext.Promise.resolve({
                        responseText: Ext.encode({features: [f1]})
                    }));
                    ajaxStub.onCall(1).returns(Ext.Promise.resolve({
                        responseText: {features: [f2]}
                    }));

                    grid.getFeatures(dft);

                    expect(ajaxStub.callCount).to.be(2);
                    var opts = ajaxStub.firstCall.args[0];
                    expect(opts.method).to.be('POST');
                    expect(opts.url).to.be('http://localhost/wfs');
                    expect(opts.xmlData).to.contain('typeName="ws:roads"');
                    expect(ajaxStub.secondCall.args[0].xmlData)
                        .to.contain('typeName="ws:rivers"');
                    return wait(20).then(function() {
                        expect(showStub.calledOnce).to.be(true);
                        expect(showStub.firstCall.args[0]).to.eql([f1, f2]);
                    });
                });

            it('logs unparseable GetFeature responses', function() {
                ajaxStub.returns(Ext.Promise.resolve({responseText: null}));
                grid.getFeatures([dft[0]]);
                return wait(20).then(function() {
                    expect(logStub.calledWith(
                        'Error! Could not parse GetFeature response!'))
                        .to.be(true);
                });
            });

            it('logs failed GetFeature requests', function() {
                ajaxStub.callsFake(function(opts) {
                    opts.failure({status: 500});
                    return Ext.Promise.reject({status: 500});
                });
                grid.getFeatures([dft[0]]);
                return wait(20).then(function() {
                    expect(showStub.called).to.be(false);
                    expect(logStub.calledWith('Error on GetFeature request:'))
                        .to.be(true);
                });
            });

            // KNOWN BUG: the results are fired once by the success callback of
            // every request and once more after all promises resolved, so each
            // feature ends up twice in the result list.
            it.skip('fires the results only once', function() {
                var f1 = geoJson('roads.1', {name: 'Main Street'});
                ajaxStub.callsFake(function(opts) {
                    var response = {responseText: Ext.encode({features: [f1]})};
                    opts.success(response);
                    return Ext.Promise.resolve(response);
                });
                grid.getFeatures([dft[0]]);
                return wait(20).then(function() {
                    expect(showStub.calledOnce).to.be(true);
                });
            });
        });

        describe('#cleanUpFeatureDataTypes', function() {
            it('keeps only allowed types without blanks in the name', function() {
                createGrid({
                    allowedFeatureTypeDataTypes: ['xsd:string', 'xsd:int']
                });
                var cleaned = grid.cleanUpFeatureDataTypes([{
                    typeName: 'roads',
                    properties: [
                        {name: 'name', type: 'xsd:string'},
                        {name: 'lanes', type: 'xsd:int'},
                        {name: 'the geom', type: 'xsd:string'},
                        {name: 'geom', type: 'gml:GeometryPropertyType'}
                    ]
                }, {
                    typeName: 'rivers',
                    properties: []
                }]);
                expect(cleaned).to.eql([{
                    typeName: 'roads',
                    properties: [
                        {name: 'name', type: 'xsd:string'},
                        {name: 'lanes', type: 'xsd:int'}
                    ]
                }, {
                    typeName: 'rivers',
                    properties: []
                }]);
            });
        });

        describe('#setupXmlPostBody', function() {
            var ft = {
                typeName: 'roads',
                properties: [
                    {name: 'name', type: 'xsd:string'},
                    {name: 'lanes', type: 'xsd:int'},
                    {name: 'length', type: 'xsd:number'},
                    {name: 'opened', type: 'xsd:date'}
                ]
            };

            it('builds a GetFeature with a filter per property', function() {
                createGrid({}, {limitToBBox: false, maxFeatures: 5});
                var xml = grid.setupXmlPostBody([ft], 'ws');
                var doc = new DOMParser().parseFromString(xml, 'text/xml');
                expect(doc.getElementsByTagName('parsererror')).to.have.length(0);
                var root = doc.documentElement;
                expect(root.localName).to.be('GetFeature');
                expect(root.getAttribute('maxFeatures')).to.be('5');
                var queries = root.getElementsByTagNameNS(
                    'http://www.opengis.net/wfs', 'Query');
                expect(queries).to.have.length(3);
                expect(queries[0].getAttribute('typeName')).to.be('ws:roads');
                expect(queries[0].getAttribute('srsName')).to.be('EPSG:3857');
                expect(xml).not.to.contain('BBOX');
                expect(xml).to.contain('<ogc:Literal>*Main*</ogc:Literal>');
                expect(xml).to.contain('<ogc:Function name="strTrim">');
                expect(xml).not.to.contain('stringFormat');
                expect(xml).to.contain('<ogc:Literal>*main*</ogc:Literal>');
                expect(xml).not.to.contain('opened');
            });

            it('uses the stringFormat extension if configured', function() {
                createGrid({}, {
                    limitToBBox: false,
                    useGeoServerStringExtension: true
                });
                var xml = grid.setupXmlPostBody([ft], 'ws');
                expect(xml).to.contain('<ogc:Function name="stringFormat">');
                expect(xml).not.to.contain('strTrim');
            });

            it('limits the search to the visible extent', function() {
                createGrid({}, {limitToBBox: true});
                var xml = grid.setupXmlPostBody([ft], 'ws');
                expect(xml).to.contain('<ogc:And><ogc:BBOX>');
                expect(xml).to.contain('<gml:Envelope srsName="EPSG:3857">');
                var extent = testObjs.map.getView().calculateExtent(
                    testObjs.map.getSize());
                expect(xml).to.contain('<gml:lowerCorner>' + extent[0] + ' ' +
                    extent[1] + '</gml:lowerCorner>');
            });

            it('falls back to the configured wfs prefix', function() {
                createGrid({}, {limitToBBox: false});
                var xml = grid.setupXmlPostBody([ft]);
                expect(xml).to.contain('typeName="prefix:roads"');
            });

            it('only queries the searchable columns of a layer', function() {
                roads.set('searchable', true);
                roads.set('searchColumns', ['lanes', 'unknown']);
                createGrid({}, {limitToBBox: false});
                var xml = grid.setupXmlPostBody([ft], 'ws');
                expect(xml.match(/<wfs:Query /g)).to.have.length(1);
                expect(xml).to.contain('<ogc:PropertyName>lanes');
                expect(xml).not.to.contain('<ogc:PropertyName>name');
            });

            // KNOWN BUG: the search term is concatenated into the XML without
            // escaping, so terms like "A & B" produce an invalid request.
            it.skip('escapes the search term', function() {
                createGrid({}, {limitToBBox: false});
                grid.setSearchTerm('A & <B>');
                var xml = grid.setupXmlPostBody([ft], 'ws');
                var doc = new DOMParser().parseFromString(xml, 'text/xml');
                expect(doc.getElementsByTagName('parsererror')).to.have.length(0);
            });
        });

        describe('#findSearchableAttributes', function() {
            var ft = {
                typeName: 'roads',
                properties: [
                    {name: 'name', type: 'xsd:string'},
                    {name: 'lanes', type: 'xsd:int'}
                ]
            };

            it('returns false for layers which are not searchable', function() {
                createGrid();
                expect(grid.findSearchableAttributes(ft)).to.not.be.ok();
                roads.set('searchable', true);
                expect(grid.findSearchableAttributes(ft)).to.not.be.ok();
            });

            it('returns the configured and existing columns', function() {
                roads.set('searchable', true);
                roads.set('searchColumns', ['name', 'missing']);
                createGrid();
                expect(grid.findSearchableAttributes(ft)).to.eql([
                    {name: 'name', type: 'xsd:string'}
                ]);
            });

            it('returns false for unknown feature types', function() {
                createGrid();
                expect(grid.findSearchableAttributes({
                    typeName: 'unknown', properties: []
                })).to.not.be.ok();
            });

            // KNOWN BUG: non-WMS tile layers (e.g. an OSM background which is
            // not blacklisted) are search layers, but getParams() is called on
            // their sources without the check done in describeFeatureTypes.
            it.skip('ignores search layers without WMS source', function() {
                var osm = new ol.layer.Tile({
                    source: new ol.source.XYZ({tileLoadFunction: Ext.emptyFn})
                });
                testObjs.map.getLayers().insertAt(0, osm);
                createGrid();
                expect(function() {
                    grid.findSearchableAttributes(ft);
                }).to.not.throwException();
            });
        });

        describe('#showSearchResults', function() {
            it('logs an error without features', function() {
                createGrid();
                grid.showSearchResults(undefined);
                expect(logStub.calledWith('No feature found')).to.be(true);
            });

            it('hides itself if nothing was found', function() {
                createGrid();
                var spy = sinon.spy();
                combo.on('checkresultsvisibility', spy);
                grid.showSearchResults([]);
                expect(grid.isHidden()).to.be(true);
                expect(combo.noWfsSearchResults).to.be(true);
                expect(spy.calledOnce).to.be(true);
            });

            it('adds the features with the matching value displayed', function() {
                createGrid();
                grid.hide();
                grid.showSearchResults([
                    geoJson('roads.1', {id: 3, name: 'Main Street', no: null}),
                    geoJson(undefined, {name: 'Other', label: 'main river'})
                ]);
                expect(grid.isVisible()).to.be(true);
                expect(combo.noWfsSearchResults).to.be(false);
                var feats = grid.searchResultVectorLayer.getSource()
                    .getFeatures();
                expect(feats).to.have.length(2);
                var byType = {};
                Ext.each(feats, function(f) {
                    byType[f.get('featuretype')] = f;
                });
                expect(byType.roads.get('displayfield')).to.be('Main Street');
                expect(byType.undefined.get('displayfield'))
                    .to.be('main river');
                expect(grid.getStore().getCount()).to.be(2);
            });

            it('transforms the features into the feature projection', function() {
                createGrid({}, {
                    wfsDataProjection: 'EPSG:4326',
                    wfsFeatureProjection: 'EPSG:3857'
                });
                grid.showSearchResults([geoJson('roads.1', {name: 'Main'})]);
                var feat = grid.searchResultVectorLayer.getSource()
                    .getFeatures()[0];
                var expected = ol.proj.fromLonLat([7, 50]);
                var coord = feat.getGeometry().getCoordinates();
                expect(coord[0]).to.be.within(expected[0] - 1e-6,
                    expected[0] + 1e-6);
            });

            it('uses the search template and layer name if set', function() {
                roads.set('searchable', true);
                roads.set('searchTemplate', 'Road: {{name}}');
                createGrid({useLayerName: true});
                var tplStub = sinon.stub(BasiGX.util.StringTemplate,
                    'getTextFromTemplate').returns('Road: Main Street');
                var feature = geoJson('roads.1', {name: 'Main Street'});
                grid.showSearchResults([feature]);
                expect(tplStub.calledOnce).to.be(true);
                expect(tplStub.firstCall.args[1]).to.be('Road: {{name}}');
                var feat = grid.searchResultVectorLayer.getSource()
                    .getFeatures()[0];
                expect(feat.get('displayfield')).to.be('Road: Main Street');
                expect(feat.get('featuretype')).to.be('roads');
                tplStub.restore();
            });
        });

        describe('highlighting', function() {
            var record;
            var feature;

            beforeEach(function() {
                createGrid();
                feature = new ol.Feature({
                    geometry: new ol.geom.Point([1000, 2000]),
                    featuretype: 'rivers'
                });
                grid.searchResultVectorLayer.getSource().addFeature(feature);
                record = grid.getStore().getAt(0);
            });

            it('highlights and flashes a hovered feature', function() {
                var flashStub = sinon.stub(BasiGX.util.Animate, 'flashFeature');
                grid.highlightFeature(grid.getView(), record);
                expect(flashStub.calledWith(feature, 1000, grid.getLayer()))
                    .to.be(true);
                expect(feature.getStyle())
                    .to.be(grid.getSearchResultHighlightFeatureStyle());
                expect(grid.getLayer().getSource().getFeatures())
                    .to.eql([feature]);
                flashStub.restore();
            });

            it('resets the style on mouse leave', function() {
                grid.getLayer().getSource().addFeature(new ol.Feature());
                grid.unhighlightFeature(grid.getView(), record);
                expect(feature.getStyle())
                    .to.be(grid.getSearchResultFeatureStyle());
                expect(grid.getLayer().getSource().getFeatures())
                    .to.have.length(0);
            });

            it('ignores records without feature', function() {
                var empty = {getFeature: function() {
                    return null;
                }, getData: function() {
                    return {};
                }};
                var flashStub = sinon.stub(BasiGX.util.Animate, 'flashFeature');
                grid.highlightFeature(grid.getView(), empty);
                grid.unhighlightFeature(grid.getView(), empty);
                grid.highlightSelectedFeature(grid.getView(), empty);
                expect(flashStub.called).to.be(false);
                expect(grid.getLayer().getSource().getFeatures())
                    .to.have.length(0);
                flashStub.restore();
            });

            it('centers on a clicked feature and shows its layer', function() {
                rivers.setVisible(false);
                grid.highlightSelectedFeature(grid.getView(), record);
                expect(feature.getStyle())
                    .to.be(grid.getSearchResultSelectFeatureStyle());
                expect(testObjs.map.getView().getCenter()).to.eql([1000, 2000]);
                expect(rivers.getVisible()).to.be(true);
            });

            it('fits the view to a clicked point if configured', function() {
                grid.setZoomToSearchResults(true);
                var fitStub = sinon.stub(testObjs.map.getView(), 'fit');
                grid.highlightSelectedFeature(grid.getView(), record);
                expect(fitStub.firstCall.args[0]).to.be(feature.getGeometry());
                expect(fitStub.firstCall.args[1].duration).to.be(500);
                fitStub.restore();
            });

            // KNOWN BUG: the resolution for zoomToScale is passed as option
            // `zoom` to ol.View#fit, which does not know such an option, so
            // the view always zooms in to the maximum for points.
            it.skip('zooms to the configured scale for points', function() {
                grid.setZoomToSearchResults(true);
                var view = testObjs.map.getView();
                grid.highlightSelectedFeature(grid.getView(), record);
                return wait(700).then(function() {
                    var expected = BasiGX.util.Map.getResolutionForScale(
                        1000, 'm');
                    expect(view.getResolution()).to.be.within(
                        expected * 0.99, expected * 1.01);
                });
            });

            it('fits other geometries without fixed zoom', function() {
                feature.setGeometry(new ol.geom.LineString([[0, 0], [10, 10]]));
                grid.setZoomToSearchResults(true);
                var fitStub = sinon.stub(testObjs.map.getView(), 'fit');
                grid.highlightSelectedFeature(grid.getView(), record);
                expect(fitStub.firstCall.args[0])
                    .to.be(feature.getGeometry());
                expect(fitStub.firstCall.args[1].zoom).to.be(undefined);
                fitStub.restore();
            });
        });
    });
});
