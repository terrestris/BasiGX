Ext.Loader.syncRequire(['BasiGX.view.container.WfsSearch']);

describe('BasiGX.view.container.WfsSearch', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.container.WfsSearch).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var inst = Ext.create('BasiGX.view.container.WfsSearch');
            expect(inst).to.be.a(BasiGX.view.container.WfsSearch);
            // teardown
            inst.destroy();
        });
    });

    describe('Searching', function() {
        var testObjs;
        var mapComponentStub;
        var ajaxStub;
        var search;
        var grid;
        var describeResponse = {featureTypes: [{
            typeName: 'trees',
            properties: [
                {name: 'name', type: 'xsd:string'},
                {name: 'height', type: 'xsd:int'},
                {name: 'with space', type: 'xsd:string'},
                {name: 'kind', type: 'xsd:string'}
            ]
        }]};
        var featureCollection = {
            type: 'FeatureCollection',
            features: [{
                type: 'Feature',
                id: 'trees.1',
                geometry: {type: 'Point', coordinates: [1, 2]},
                properties: {name: 'Oak', kind: 'oak tree'}
            }, {
                type: 'Feature',
                id: 'trees.2',
                geometry: {type: 'Point', coordinates: [3, 4]},
                properties: {name: 'Old oak', kind: null}
            }]
        };

        beforeEach(function() {
            testObjs = TestUtil.setupTestObjects({
                mapOpts: {
                    view: new ol.View({center: [0, 0], zoom: 2})
                }
            });
            // other specs may leave map components behind, use ours
            mapComponentStub = sinon.stub(BasiGX.util.Map, 'getMapComponent')
                .returns(testObjs.mapComponent);
            ajaxStub = sinon.stub(Ext.Ajax, 'request');
            search = Ext.create('BasiGX.view.container.WfsSearch', {
                typeDelay: 1,
                wfsServerUrl: 'http://example.com/wfs',
                layers: [
                    new ol.layer.Image({
                        source: new ol.source.ImageWMS({
                            url: 'http://example.com/wms',
                            params: {LAYERS: 'forest:trees'}
                        })
                    }),
                    new ol.layer.Tile({
                        source: new ol.source.TileWMS({
                            url: 'http://example.com/wms',
                            params: {LAYERS: 'forest:roads'}
                        })
                    }),
                    new ol.layer.Vector({source: new ol.source.Vector()})
                ]
            });
            grid = search.down('grid[name=searchresultgrid]');
        });

        afterEach(function() {
            search.destroy();
            ajaxStub.restore();
            mapComponentStub.restore();
            TestUtil.teardownTestObjects(testObjs);
        });

        it('adds a result layer to the map', function() {
            var layer = search.searchResultVectorLayer;
            expect(testObjs.map.getLayers().getArray()).to.contain(layer);
            expect(layer.get('name')).to.be(
                BasiGX.view.container.WfsSearch.SEARCH_RESULT_VECTOR_LAYER_NAME
            );
        });

        it('logs an error without layers', function() {
            var errorStub = sinon.stub(Ext.log, 'error');
            var withoutLayers = Ext.create(
                'BasiGX.view.container.WfsSearch'
            );
            errorStub.restore();
            withoutLayers.destroy();
            expect(errorStub.calledWith('No layers given to search component!'))
                .to.be(true);
        });

        it('uses custom columns', function() {
            var custom = Ext.create('BasiGX.view.container.WfsSearch', {
                layers: search.getLayers(),
                columns: [{dataIndex: 'name'}]
            });
            var columns = custom.down('grid').getColumns();
            expect(columns).to.have.length(2);
            expect(columns[1].dataIndex).to.be('name');
            custom.destroy();
        });

        it('adds a cluster layer if configured', function() {
            var clustering = Ext.create('BasiGX.view.container.WfsSearch', {
                layers: search.getLayers(),
                clusterResults: true
            });
            expect(testObjs.map.getLayers().getArray())
                .to.contain(clustering.clusterLayer);
            var cluster = new ol.Feature({features: [new ol.Feature()]});
            var style = clustering.clusterLayer.getStyle()(cluster);
            expect(style[0].getText().getText()).to.be('1');
            // the radius is limited to half of the cluster distance
            expect(clustering.clusterStyleFn(3, 100)[0].getImage()
                .getRadius()).to.be(20);
            clustering.destroy();
        });

        describe('#handleKeyDown', function() {
            it('ignores too short search terms', function() {
                var describeStub = sinon.stub(search, 'describeFeatureTypes');
                search.down('textfield').setValue('ab');
                expect(search.searchTerm).to.be(null);
                expect(describeStub.called).to.be(false);
            });
            it('describes the feature types after a delay', function(done) {
                sinon.stub(search, 'describeFeatureTypes').callsFake(
                    function() {
                        expect(search.searchTerm).to.be('oak');
                        done();
                    }
                );
                search.down('textfield').setValue('oak');
            });
        });

        describe('#describeFeatureTypes', function() {
            it('requests all WMS layers at once', function() {
                search.describeFeatureTypes();
                var url = ajaxStub.firstCall.args[0].url;
                expect(url.indexOf('http://example.com/wfs?')).to.be(0);
                expect(url).to.contain('REQUEST=DescribeFeatureType&');
                expect(url).to.contain(
                    'TYPENAME=forest:trees,forest:roads&'
                );
            });
            it('fires the parsed response', function() {
                var fired = sinon.stub();
                search.un('describeFeatureTypeResponse', search.getFeatures);
                search.on('describeFeatureTypeResponse', fired);
                search.describeFeatureTypes();
                var opts = ajaxStub.firstCall.args[0];
                opts.success({responseText: JSON.stringify(describeResponse)});
                opts.success({responseText: describeResponse});
                expect(fired.firstCall.args[0]).to.eql(describeResponse);
                expect(fired.secondCall.args[0]).to.be(describeResponse);
            });
            it('ignores unparseable responses', function() {
                var errorStub = sinon.stub(Ext.log, 'error');
                var fired = sinon.spy();
                search.on('describeFeatureTypeResponse', fired);
                search.describeFeatureTypes();
                ajaxStub.firstCall.args[0].success({responseText: 42});
                errorStub.restore();
                expect(errorStub.calledOnce).to.be(true);
                expect(fired.called).to.be(false);
            });
            it('logs failed requests', function() {
                var errorStub = sinon.stub(Ext.log, 'error');
                search.describeFeatureTypes();
                ajaxStub.firstCall.args[0].failure({status: 500});
                errorStub.restore();
                expect(errorStub.calledOnce).to.be(true);
            });
        });

        describe('#cleanUpFeatureDataTypes', function() {
            it('keeps string properties without spaces', function() {
                var got = search.cleanUpFeatureDataTypes(
                    describeResponse.featureTypes
                );
                expect(got).to.have.length(1);
                expect(got[0].typeName).to.be('trees');
                expect(Ext.Array.pluck(got[0].properties, 'name'))
                    .to.eql(['name', 'kind']);
            });
        });

        describe('#setupXmlPostBody', function() {
            it('creates a like query per property', function() {
                search.searchTerm = 'oak';
                var xml = search.setupXmlPostBody([{
                    typeName: 'trees',
                    properties: [{name: 'name'}, {name: 'kind'}]
                }]);
                expect(xml.match(/<wfs:Query typeName="trees">/g))
                    .to.have.length(2);
                expect(xml).to.contain(
                    '<ogc:PropertyName>kind</ogc:PropertyName>'
                );
                expect(xml).to.contain('<ogc:Literal>*oak*</ogc:Literal>');
                expect(xml).to.contain('matchCase="false"');
            });
        });

        describe('#getFeatures', function() {
            it('posts the GetFeature request', function() {
                search.searchTerm = 'oak';
                search.getFeatures(describeResponse);
                var opts = ajaxStub.firstCall.args[0];
                expect(opts.url).to.be('http://example.com/wfs');
                expect(opts.method).to.be('POST');
                expect(opts.xmlData).to.contain(
                    '<ogc:PropertyName>name</ogc:PropertyName>'
                );
                expect(opts.xmlData).to.not.contain('height');
            });
            it('fires the parsed response', function() {
                var fired = sinon.stub();
                search.un('getFeatureResponse', search.showSearchResults);
                search.on('getFeatureResponse', fired);
                search.getFeatures(describeResponse);
                var opts = ajaxStub.firstCall.args[0];
                opts.success({responseText: JSON.stringify(featureCollection)});
                opts.success({responseText: featureCollection});
                expect(fired.firstCall.args[0]).to.eql(featureCollection);
                expect(fired.secondCall.args[0]).to.be(featureCollection);
            });
            it('ignores unparseable responses', function() {
                var errorStub = sinon.stub(Ext.log, 'error');
                var fired = sinon.spy();
                search.on('getFeatureResponse', fired);
                search.getFeatures(describeResponse);
                ajaxStub.firstCall.args[0].success({responseText: 42});
                errorStub.restore();
                expect(errorStub.calledOnce).to.be(true);
                expect(fired.called).to.be(false);
            });
            it('logs failed requests', function() {
                var errorStub = sinon.stub(Ext.log, 'error');
                search.getFeatures(describeResponse);
                ajaxStub.firstCall.args[0].failure({status: 500});
                errorStub.restore();
                expect(errorStub.calledOnce).to.be(true);
            });
        });

        describe('#showSearchResults', function() {
            it('adds the features with display field and type', function() {
                var zoomStub = sinon.stub(search, 'zoomToExtent');
                search.searchTerm = 'oak';
                search.showSearchResults(
                    Ext.clone(featureCollection)
                );
                var features = search.searchResultVectorLayer.getSource()
                    .getFeatures();
                expect(features).to.have.length(2);
                var byId = {};
                Ext.each(features, function(f) {
                    byId[f.getId()] = f;
                });
                // the first property containing the search term (case
                // insensitive) is shown
                expect(byId['trees.1'].get('displayfield')).to.be('Oak');
                expect(byId['trees.2'].get('displayfield')).to.be('Old oak');
                expect(byId['trees.1'].get('featuretype')).to.be('trees');
                expect(grid.hidden).to.be(false);
                expect(zoomStub.calledOnce).to.be(true);
            });
            it('does nothing for empty results', function() {
                var zoomStub = sinon.stub(search, 'zoomToExtent');
                search.showSearchResults({features: []});
                expect(grid.hidden).to.be(true);
                expect(zoomStub.called).to.be(false);
            });
        });

        describe('#resetSearchGridAndText', function() {
            it('clears text, results and grid', function() {
                sinon.stub(search, 'zoomToExtent');
                search.searchTerm = 'oak';
                search.showSearchResults(Ext.clone(featureCollection));
                search.resetSearchGridAndText();
                expect(search.down('textfield').getValue()).to.be('');
                expect(search.searchResultVectorLayer.getSource()
                    .getFeatures()).to.have.length(0);
                expect(grid.hidden).to.be(true);
                expect(grid.getStore().getCount()).to.be(0);
            });
        });

        describe('Highlighting', function() {
            var feature;
            var record;
            var tableView;
            var updateStub;
            var flashStub;

            beforeEach(function() {
                feature = new ol.Feature(new ol.geom.Point([0, 0]));
                record = {olObject: feature};
                tableView = {
                    getSelection: function() {
                        return [];
                    },
                    getStore: function() {
                        return {
                            each: function(fn, scope) {
                                fn.call(scope, record);
                            }
                        };
                    },
                    getRowByRecord: function() {
                        return 'row';
                    }
                };
                updateStub = sinon.stub(search, 'updateRenderer');
                flashStub = sinon.stub(BasiGX.util.Animate, 'flashFeature');
            });

            afterEach(function() {
                flashStub.restore();
            });

            it('highlights and resets hovered features', function() {
                search.highlightFeature(tableView, record, 'item');
                expect(feature.getStyle().getImage().getRadius()).to.be(5);
                expect(flashStub.calledOnce).to.be(true);
                search.unhighlightFeature(tableView, record, 'item');
                expect(feature.getStyle())
                    .to.be(search.getSearchResultFeatureStyle());
                expect(updateStub.calledTwice).to.be(true);
            });
            it('selects clicked features', function() {
                var zoomStub = sinon.stub(search, 'zoomToExtent');
                search.highlightSelectedFeature(tableView, record, 'item');
                expect(feature.getStyle())
                    .to.be(search.getSearchResultSelectFeatureStyle());
                expect(zoomStub.calledOnce).to.be(true);
            });
        });

        describe('#zoomToExtent', function() {
            it('fits the view to the extent', function() {
                var fitSpy = sinon.spy(testObjs.map.getView(), 'fit');
                search.zoomToExtent([0, 0, 10, 10]);
                expect(fitSpy.firstCall.args[0]).to.eql([0, 0, 10, 10]);
                expect(fitSpy.firstCall.args[1]).to.eql({duration: 500});
            });
        });

        describe('Grid rendering', function() {
            it('renders the display field with a quicktip', function() {
                var col = grid.getColumns()[1];
                expect(col.renderer('Oak')).to.be(
                    '<span data-qtip="Oak">Oak</span>');
            });

            it('updates the symbolizer when the widget attaches', function() {
                sinon.stub(search, 'zoomToExtent');
                search.searchTerm = 'oak';
                search.showSearchResults(Ext.clone(featureCollection));
                var record = grid.getStore().getAt(0);
                var widgetCol = grid.getColumns()[0];
                var gxRenderer = {update: sinon.spy()};
                widgetCol.onWidgetAttach(widgetCol, gxRenderer, record);
                var arg = gxRenderer.update.firstCall.args[0];
                expect(arg.feature).to.be(record.olObject);
                expect(arg.symbolizers).to.be.ok();
            });

            it('updates the style of a rendered symbolizer', function() {
                var div = TestUtil.setupTestDiv();
                var feature = new ol.Feature(new ol.geom.Point([0, 0]));
                var renderer = Ext.create('GeoExt.component.FeatureRenderer', {
                    renderTo: div,
                    feature: feature
                });
                var style = new ol.style.Style();
                search.updateRenderer(div, style);
                var src = renderer.map.getLayers().getArray()[0].getSource();
                expect(src.getFeatures()[0].getStyle()).to.be(style);
                renderer.destroy();
                TestUtil.teardownTestDiv(div);
            });
        });

        describe('#handleKeyDown (typing)', function() {
            it('restarts the delay on further input', function() {
                var describeStub = sinon.stub(search, 'describeFeatureTypes');
                var field = search.down('textfield');
                field.setValue('oaks');
                var firstTask = search.typeDelayTask;
                var cancelSpy = sinon.spy(firstTask, 'cancel');
                field.setValue('oaks2');
                expect(cancelSpy.calledOnce).to.be(true);
                expect(search.typeDelayTask).to.not.be(firstTask);
                expect(search.searchTerm).to.be('oaks2');
                search.typeDelayTask.cancel();
                expect(describeStub.called).to.be(false);
            });
        });

        describe('Highlighting (repeated events)', function() {
            it('ignores repeated enter and leave events', function() {
                var updateStub = sinon.stub(search, 'updateRenderer');
                var flashStub = sinon.stub(BasiGX.util.Animate,
                    'flashFeature');
                var record = {
                    olObject: new ol.Feature(new ol.geom.Point([0, 0]))
                };
                var tableView = {
                    getSelection: function() {
                        return [];
                    }
                };
                search.highlightFeature(tableView, record, 'item');
                search.highlightFeature(tableView, record, 'item');
                expect(flashStub.calledOnce).to.be(true);
                search.unhighlightFeature(tableView, record, 'item');
                search.unhighlightFeature(tableView, record, 'item');
                expect(updateStub.calledTwice).to.be(true);
                flashStub.restore();
            });
        });
    });
});
