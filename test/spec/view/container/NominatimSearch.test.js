Ext.Loader.syncRequire(['BasiGX.view.container.NominatimSearch']);

describe('BasiGX.view.container.NominatimSearch', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.container.NominatimSearch).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var inst = Ext.create('BasiGX.view.container.NominatimSearch');
            expect(inst).to.be.a(BasiGX.view.container.NominatimSearch);
            // teardown
            inst.destroy();
        });
    });

    describe('Searching', function() {
        var testObjs;
        var mapComponentStub;
        var ajaxStub;
        var search;
        var results = [{
            lon: '7.1',
            lat: '50.7',
            type: 'city',
            osm_id: 1,
            display_name: 'Bonn, Nordrhein-Westfalen'
        }, {
            lon: '7.2',
            lat: '50.8',
            type: 'street',
            osm_id: 2,
            display_name: 'Bonner Straße, Köln'
        }];

        /**
         * Creates the search container with the given config.
         *
         * @param {Object} cfg Additional configuration.
         * @return {BasiGX.view.container.NominatimSearch} The search.
         */
        function createSearch(cfg) {
            return Ext.create('BasiGX.view.container.NominatimSearch', cfg);
        }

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
            search = createSearch({typeDelay: 1});
        });

        afterEach(function() {
            if (search && !search.destroyed) {
                search.destroy();
            }
            ajaxStub.restore();
            mapComponentStub.restore();
            TestUtil.teardownTestObjects(testObjs);
        });

        it('adds a result layer to the map', function() {
            var layers = testObjs.map.getLayers().getArray();
            expect(layers).to.contain(search.searchResultVectorLayer);
            expect(search.searchResultVectorLayer.get('name'))
                .to.be('nominatimsearchresult');
            expect(search.clusterLayer).to.be(null);
        });

        it('adds a cluster layer if configured', function() {
            var clustering = createSearch({clusterResults: true});
            var layers = testObjs.map.getLayers().getArray();
            expect(layers).to.contain(clustering.clusterLayer);
            expect(clustering.searchResultVectorLayer.getVisible())
                .to.be(false);
            clustering.destroy();
        });

        describe('#handleKeyDown', function() {
            it('ignores too short search terms', function() {
                var triggerStub = sinon.stub(search, 'triggerSearch');
                var field = search.down('textfield');
                field.setValue('ab');
                expect(search.searchTerm).to.be(null);
                expect(triggerStub.called).to.be(false);
            });
            it('triggers a delayed search', function(done) {
                sinon.stub(search, 'triggerSearch').callsFake(function() {
                    expect(search.searchTerm).to.be('bonn');
                    done();
                });
                search.down('textfield').setValue('bonn');
            });
            it('cancels a pending search', function(done) {
                var triggerStub = sinon.stub(search, 'triggerSearch')
                    .callsFake(function() {
                        expect(triggerStub.calledOnce).to.be(true);
                        expect(search.searchTerm).to.be('bonner');
                        done();
                    });
                var field = search.down('textfield');
                field.setValue('bonn');
                field.setValue('bonner');
            });
        });

        describe('#triggerSearch', function() {
            beforeEach(function() {
                search.searchTerm = 'bonn';
            });

            it('requests the nominatim url', function() {
                search.triggerSearch();
                var url = ajaxStub.firstCall.args[0].url;
                expect(url.indexOf('https://nominatim.terrestris.de?'))
                    .to.be(0);
                expect(url).to.contain('q=bonn&');
                expect(url).to.contain('format=json&');
                expect(url).to.contain('limit=100&');
                expect(url).to.contain('bounded=1&');
            });
            it('shows the results of the response', function() {
                var showSpy = sinon.spy(search, 'showSearchResults');
                // the listener was bound before the spy, fire it again
                search.un('nominatimResponse', search.showSearchResults);
                search.on('nominatimResponse', showSpy);
                search.triggerSearch();
                ajaxStub.firstCall.args[0].success({
                    responseText: JSON.stringify(results)
                });
                expect(showSpy.calledOnce).to.be(true);
                expect(showSpy.firstCall.args[0]).to.eql(results);
            });
            it('accepts already parsed object responses', function() {
                var parsed = {};
                var fired = sinon.stub();
                search.un('nominatimResponse', search.showSearchResults);
                search.on('nominatimResponse', fired);
                search.triggerSearch();
                ajaxStub.firstCall.args[0].success({responseText: parsed});
                expect(fired.firstCall.args[0]).to.be(parsed);
            });
            it('logs failed requests', function() {
                var errorStub = sinon.stub(Ext.log, 'error');
                search.triggerSearch();
                ajaxStub.firstCall.args[0].failure({status: 500});
                errorStub.restore();
                expect(errorStub.calledOnce).to.be(true);
            });
            it('handles unparseable responses', function() {
                var errorStub = sinon.stub(Ext.log, 'error');
                search.triggerSearch();
                var opts = ajaxStub.firstCall.args[0];
                try {
                    expect(function() {
                        opts.success({responseText: 42});
                    }).to.not.throwException();
                } finally {
                    errorStub.restore();
                }
            });
        });

        describe('#showSearchResults', function() {
            it('adds the results as features and shows the grid', function() {
                var zoomStub = sinon.stub(search, 'zoomToExtent');
                search.searchTerm = 'bonn';
                search.showSearchResults(results);
                var features = search.searchResultVectorLayer.getSource()
                    .getFeatures();
                expect(features).to.have.length(2);
                var grid = search.down('grid');
                expect(grid.hidden).to.be(false);
                expect(zoomStub.calledOnce).to.be(true);
                var bonn = features[0];
                var coords = ol.proj.toLonLat(
                    bonn.getGeometry().getCoordinates()
                );
                expect(coords[0]).to.be.within(7.0999, 7.1001);
                expect(bonn.get('properties').osm_id).to.be(1);
            });
            it('displays the first value matching the search term', function() {
                sinon.stub(search, 'zoomToExtent');
                search.searchTerm = 'straße';
                search.showSearchResults(results);
                var features = search.searchResultVectorLayer.getSource()
                    .getFeatures();
                // no match: the display name is used
                expect(features[0].get('displayfield'))
                    .to.be('Bonn, Nordrhein-Westfalen');
                expect(features[1].get('displayfield'))
                    .to.be('Bonner Straße, Köln');
            });
            it('does nothing for empty results', function() {
                var zoomStub = sinon.stub(search, 'zoomToExtent');
                search.showSearchResults([]);
                expect(search.down('grid').hidden).to.be(true);
                expect(zoomStub.called).to.be(false);
            });
        });

        describe('#resetSearchGridAndText', function() {
            it('clears the text, the results and hides the grid', function() {
                sinon.stub(search, 'zoomToExtent');
                search.searchTerm = 'bonn';
                search.showSearchResults(results);
                search.down('textfield').suspendEvents();
                search.down('textfield').setValue('bonn');
                search.resetSearchGridAndText();
                expect(search.down('textfield').getValue()).to.be('');
                expect(search.searchResultVectorLayer.getSource()
                    .getFeatures()).to.have.length(0);
                expect(search.down('grid').hidden).to.be(true);
            });
        });

        describe('#zoomToExtent', function() {
            it('fits the view to the extent', function() {
                var fitSpy = sinon.spy(testObjs.map.getView(), 'fit');
                search.zoomToExtent([0, 0, 10, 10]);
                expect(fitSpy.calledOnce).to.be(true);
                expect(fitSpy.firstCall.args[0]).to.eql([0, 0, 10, 10]);
            });
        });

        describe('Highlighting', function() {
            var feature;
            var record;
            var tableView;
            var updateStub;
            var flashStub;

            beforeEach(function() {
                feature = new ol.Feature({
                    geometry: new ol.geom.Point([0, 0]),
                    properties: {osm_id: 1}
                });
                record = {olObject: feature};
                tableView = {
                    selection: [],
                    getSelection: function() {
                        return this.selection;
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
                flashStub = sinon.stub(BasiGX.util.Animate, 'flashFeature')
                    .returns('key');
            });

            afterEach(function() {
                flashStub.restore();
            });

            it('highlights hovered features', function() {
                search.highlightFeature(tableView, record, 'item');
                var style = feature.getStyle();
                expect(style.getImage().getRadius()).to.be(5);
                expect(updateStub.calledWith('item')).to.be(true);
                expect(flashStub.calledOnce).to.be(true);
                expect(search.flashListenerKey).to.be('key');
                // hovering the same record again does nothing
                search.highlightFeature(tableView, record, 'item');
                expect(flashStub.calledOnce).to.be(true);
            });
            it('does not restyle the selected record', function() {
                tableView.selection = [record];
                search.highlightFeature(tableView, record, 'item');
                expect(feature.getStyle()).to.be(null);
                expect(updateStub.called).to.be(false);
            });
            it('resets the style when the mouse leaves', function() {
                search.unhighlightFeature(tableView, record, 'item');
                expect(feature.getStyle())
                    .to.be(search.getSearchResultFeatureStyle());
                expect(updateStub.calledOnce).to.be(true);
                search.unhighlightFeature(tableView, record, 'item');
                expect(updateStub.calledOnce).to.be(true);
            });
            it('selects clicked features and zooms to them', function() {
                var zoomStub = sinon.stub(search, 'zoomToExtent');
                search.highlightSelectedFeature(tableView, record, 'item');
                expect(feature.getStyle())
                    .to.be(search.getSearchResultSelectFeatureStyle());
                expect(updateStub.calledWith('row')).to.be(true);
                expect(updateStub.calledWith('item')).to.be(true);
                expect(zoomStub.calledWith(feature.getGeometry()))
                    .to.be(true);
            });
        });

        describe('Clustering', function() {
            var clustering;

            beforeEach(function() {
                clustering = createSearch({clusterResults: true});
            });

            afterEach(function() {
                clustering.destroy();
            });

            it('limits the radius of the cluster style', function() {
                var styles = clustering.clusterStyleFn(3, 100);
                var image = styles[0].getImage();
                expect(image.getRadius()).to.be(20);
                expect(styles[0].getText().getText()).to.be('3');
                expect(clustering.clusterStyleFn(1, 9)[0].getImage()
                    .getRadius()).to.be(9);
            });
            it('labels the cluster style with the amount', function() {
                var styles = clustering.clusterStyleFn(3, 9);
                expect(styles[0].getImage().getRadius()).to.be(9);
                expect(styles[0].getText().getText()).to.be('3');
            });
            it('styles clusters by their size and caches it', function() {
                var cluster = new ol.Feature({
                    features: [new ol.Feature(), new ol.Feature()]
                });
                var styleFn = clustering.clusterLayer.getStyle();
                var style = styleFn(cluster);
                expect(style[0].getText().getText()).to.be('2');
                expect(styleFn(cluster)).to.be(style);
            });
            it('finds the cluster of a feature by osm id', function() {
                var member = new ol.Feature({properties: {osm_id: 5}});
                var other = new ol.Feature({properties: {osm_id: 6}});
                var clusterA = new ol.Feature({features: [other]});
                var clusterB = new ol.Feature({features: [member]});
                var empty = new ol.Feature({features: []});
                sinon.stub(clustering.clusterLayer.getSource(), 'getFeatures')
                    .returns([empty, clusterA, clusterB]);
                expect(clustering.getClusterFeatureFromFeature(
                    new ol.Feature({properties: {osm_id: 5}})
                )).to.be(clusterB);
                expect(clustering.getClusterFeatureFromFeature(
                    new ol.Feature({properties: {osm_id: 7}})
                )).to.be(undefined);
            });
            it('highlights the cluster of hovered features', function() {
                var member = new ol.Feature({
                    geometry: new ol.geom.Point([0, 0]),
                    properties: {osm_id: 5}
                });
                var cluster = new ol.Feature({
                    geometry: new ol.geom.Point([0, 0]),
                    features: [member, new ol.Feature()]
                });
                sinon.stub(clustering, 'getClusterFeatureFromFeature')
                    .returns(cluster);
                var updateStub = sinon.stub(clustering, 'updateRenderer');
                var flashStub = sinon.stub(
                    BasiGX.util.Animate, 'flashFeature'
                );
                var tableView = {
                    getSelection: function() {
                        return [];
                    }
                };
                clustering.highlightFeature(
                    tableView, {olObject: member}, 'item'
                );
                clustering.unhighlightFeature(
                    tableView, {olObject: member}, 'item'
                );
                flashStub.restore();
                var style = cluster.getStyle();
                expect(style.getText().getText()).to.be('2');
                expect(flashStub.calledWith(cluster)).to.be(true);
                expect(updateStub.calledTwice).to.be(true);
            });
            it('resets all rows with the cluster style on select',
                function() {
                    var feature = new ol.Feature(new ol.geom.Point([0, 0]));
                    var record = {olObject: feature};
                    var tableView = {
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
                    var updateStub = sinon.stub(clustering, 'updateRenderer');
                    sinon.stub(clustering, 'zoomToExtent');
                    clustering.highlightSelectedFeature(tableView, record,
                        'item');
                    var rowStyle = updateStub.firstCall.args[1];
                    expect(updateStub.firstCall.args[0]).to.be('row');
                    expect(rowStyle[0].getText().getText()).to.be('');
                    expect(feature.getStyle()).to.be(
                        clustering.getSearchResultSelectFeatureStyle());
                }
            );
        });

        describe('Grid rendering', function() {
            it('renders the display field with a quicktip', function() {
                var col = search.down('grid').getColumns()[1];
                expect(col.renderer('Bonn')).to.be(
                    '<span data-qtip="Bonn">Bonn</span>');
            });

            it('updates the symbolizer when the widget attaches', function() {
                sinon.stub(search, 'zoomToExtent');
                search.searchTerm = 'bonn';
                search.showSearchResults(results);
                var grid = search.down('grid');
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
    });
});
