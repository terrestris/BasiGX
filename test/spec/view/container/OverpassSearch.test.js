Ext.Loader.syncRequire(['BasiGX.view.container.OverpassSearch']);

describe('BasiGX.view.container.OverpassSearch', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.container.OverpassSearch).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var inst = Ext.create('BasiGX.view.container.OverpassSearch');
            expect(inst).to.be.a(BasiGX.view.container.OverpassSearch);
            // teardown
            inst.destroy();
        });
    });

    describe('Searching', function() {
        var testObjs;
        var mapComponentStub;
        var ajaxStub;
        var search;
        var tagGrid;
        var resultGrid;
        var overpassResponse = {elements: [{
            lon: 7.1,
            lat: 50.7,
            tags: {name: 'Rheinaue'}
        }, {
            lon: 7.2,
            lat: 50.8,
            tags: {}
        }]};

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
            search = Ext.create('BasiGX.view.container.OverpassSearch', {
                typeDelay: 1
            });
            tagGrid = search.down('grid[name=tagfinderresultgrid]');
            resultGrid = search.down('grid[name=overpasssearchresultgrid]');
        });

        afterEach(function() {
            search.destroy();
            ajaxStub.restore();
            mapComponentStub.restore();
            TestUtil.teardownTestObjects(testObjs);
        });

        it('adds a result layer to the map', function() {
            expect(testObjs.map.getLayers().getArray())
                .to.contain(search.searchResultVectorLayer);
        });

        describe('#handleKeyDown', function() {
            it('ignores too short search terms', function() {
                var findStub = sinon.stub(search, 'findTagForSearchTerm');
                search.down('textfield').setValue('ab');
                expect(search.searchTerm).to.be(null);
                expect(findStub.called).to.be(false);
            });
            it('looks for tags after a delay', function(done) {
                sinon.stub(search, 'findTagForSearchTerm').callsFake(
                    function() {
                        expect(search.searchTerm).to.be('park');
                        done();
                    }
                );
                search.down('textfield').setValue('park');
            });
        });

        describe('#findTagForSearchTerm', function() {
            beforeEach(function() {
                search.searchTerm = 'park & ride';
            });

            it('requests the tag finder', function() {
                search.findTagForSearchTerm();
                var url = ajaxStub.firstCall.args[0].url;
                expect(url.indexOf(search.getTagFinderUrl() + '?')).to.be(0);
                expect(url).to.contain('query=park%20%26%20ride&');
                expect(url).to.contain('lang=de&');
            });
            it('shows the tags of the response', function() {
                search.findTagForSearchTerm();
                ajaxStub.firstCall.args[0].success({
                    responseText: JSON.stringify([{
                        isTag: true,
                        prefLabel: 'leisure=park',
                        termRelated: {de: ['Park']},
                        countAll: 10
                    }, {
                        isTag: false,
                        prefLabel: 'park',
                        termRelated: {de: []},
                        countAll: 99
                    }])
                });
                expect(tagGrid.hidden).to.be(false);
                var store = tagGrid.getStore();
                expect(store.getCount()).to.be(1);
                expect(store.getAt(0).get('prefLabel')).to.be('leisure=park');
                expect(store.getAt(0).get('termRelated')).to.be('Park');
            });
            it('informs the user if nothing was found', function() {
                var infoStub = sinon.stub(BasiGX.util.MsgBox, 'info');
                search.findTagForSearchTerm();
                ajaxStub.firstCall.args[0].success({responseText: '[]'});
                infoStub.restore();
                expect(infoStub.calledWith('Keine passenden Einträge gefunden'))
                    .to.be(true);
            });
            it('ignores unparseable responses', function() {
                var errorStub = sinon.stub(Ext.log, 'error');
                var fired = sinon.spy();
                search.on('tagfinderResponse', fired);
                search.findTagForSearchTerm();
                var opts = ajaxStub.firstCall.args[0];
                expect(function() {
                    opts.success({responseText: 42});
                }).to.not.throwException();
                errorStub.restore();
                expect(errorStub.calledOnce).to.be(true);
                expect(fired.called).to.be(false);
            });
            it('accepts already parsed arrays', function() {
                search.findTagForSearchTerm();
                ajaxStub.firstCall.args[0].success({responseText: [{
                    isTag: true,
                    prefLabel: 'amenity=bench',
                    termRelated: {de: ['Bank']},
                    countAll: 1
                }]});
                expect(tagGrid.getStore().getCount()).to.be(1);
            });
            it('logs failed requests', function() {
                var errorStub = sinon.stub(Ext.log, 'error');
                search.findTagForSearchTerm();
                ajaxStub.firstCall.args[0].failure({status: 500});
                errorStub.restore();
                expect(errorStub.calledOnce).to.be(true);
            });
        });

        describe('#triggerSearch', function() {
            var tagRecord = {data: {prefLabel: 'leisure=park'}};

            it('requests nodes with the selected tag', function() {
                search.triggerSearch(tagGrid, tagRecord);
                var opts = ajaxStub.firstCall.args[0];
                expect(opts.url).to.be(search.getOverpassUrl() + '?');
                expect(opts.params.data).to.be(
                    '[out:json];node[leisure=park](' +
                    search.getViewboxlbrt() + ');out 300 qt;'
                );
            });
            it('hides a visible tag grid', function() {
                var div = TestUtil.setupTestDiv();
                search.render(div);
                tagGrid.show();
                search.triggerSearch(tagGrid, tagRecord);
                expect(tagGrid.isVisible()).to.be(false);
                TestUtil.teardownTestDiv(div);
            });
            it('fires the parsed response', function() {
                var fired = sinon.stub();
                search.un('overpassResponse', search.showSearchResults, search);
                search.on('overpassResponse', fired);
                search.triggerSearch(tagGrid, tagRecord);
                var opts = ajaxStub.firstCall.args[0];
                opts.success({responseText: JSON.stringify(overpassResponse)});
                opts.success({responseText: overpassResponse});
                expect(fired.firstCall.args[0]).to.eql(overpassResponse);
                expect(fired.secondCall.args[0]).to.be(overpassResponse);
            });
            it('ignores unparseable responses', function() {
                var errorStub = sinon.stub(Ext.log, 'error');
                var fired = sinon.spy();
                search.on('overpassResponse', fired);
                search.triggerSearch(tagGrid, tagRecord);
                ajaxStub.firstCall.args[0].success({responseText: 42});
                errorStub.restore();
                expect(fired.called).to.be(false);
            });
            it('logs failed requests', function() {
                var errorStub = sinon.stub(Ext.log, 'error');
                search.triggerSearch(tagGrid, tagRecord);
                ajaxStub.firstCall.args[0].failure({status: 500});
                errorStub.restore();
                expect(errorStub.calledOnce).to.be(true);
            });
        });

        describe('#showSearchResults', function() {
            it('adds named features and zooms to them', function() {
                var zoomStub = sinon.stub(search, 'zoomToExtent');
                search.showSearchResults(overpassResponse);
                var features = search.searchResultVectorLayer.getSource()
                    .getFeatures();
                expect(features).to.have.length(2);
                expect(features[0].get('displayfield')).to.be('Rheinaue');
                expect(features[1].get('displayfield'))
                    .to.be('Kein Name gefunden');
                expect(resultGrid.hidden).to.be(false);
                expect(zoomStub.calledOnce).to.be(true);
            });
            it('does nothing for empty results', function() {
                var zoomStub = sinon.stub(search, 'zoomToExtent');
                search.showSearchResults({elements: []});
                expect(resultGrid.hidden).to.be(true);
                expect(zoomStub.called).to.be(false);
            });
        });

        describe('#resetSearchGridAndText', function() {
            it('clears text, results and both grids', function() {
                sinon.stub(search, 'zoomToExtent');
                search.showSearchResults(overpassResponse);
                tagGrid.getStore().loadData([{
                    prefLabel: 'a',
                    termRelated: {de: ['b']},
                    countAll: 1
                }]);
                tagGrid.show();
                search.resetSearchGridAndText();
                expect(search.down('textfield').getValue()).to.be('');
                expect(search.searchResultVectorLayer.getSource()
                    .getFeatures()).to.have.length(0);
                expect(resultGrid.hidden).to.be(true);
                expect(tagGrid.hidden).to.be(true);
                expect(tagGrid.getStore().getCount()).to.be(0);
            });
        });

        describe('#zoomToExtent', function() {
            it('fits the view to the extent', function() {
                var fitSpy = sinon.spy(testObjs.map.getView(), 'fit');
                search.zoomToExtent([0, 0, 10, 10]);
                expect(fitSpy.firstCall.args[0]).to.eql([0, 0, 10, 10]);
            });
        });

        describe('Clustering', function() {
            it('limits the radius of the cluster style', function() {
                var clustering = Ext.create(
                    'BasiGX.view.container.OverpassSearch',
                    {clusterResults: true}
                );
                var styles = clustering.clusterStyleFn(3, 100);
                clustering.destroy();
                expect(styles[0].getImage().getRadius()).to.be(20);
                expect(styles[0].getText().getText()).to.be('3');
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

        describe('Grid rendering', function() {
            it('renders cells with a quicktip', function() {
                var cols = tagGrid.getColumns();
                expect(cols[0].renderer('amenity=parking')).to.be(
                    '<span data-qtip="amenity=parking">amenity=parking' +
                    '</span>');
                expect(cols[1].renderer('Parkplatz')).to.be(
                    '<span data-qtip="Parkplatz">Parkplatz</span>');
                var resultCol = resultGrid.getColumns()[1];
                expect(resultCol.renderer('Rheinaue')).to.be(
                    '<span data-qtip="Rheinaue">Rheinaue</span>');
            });

            it('updates the symbolizer when the widget attaches', function() {
                sinon.stub(search, 'zoomToExtent');
                search.showSearchResults(overpassResponse);
                var record = resultGrid.getStore().getAt(0);
                var widgetCol = resultGrid.getColumns()[0];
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
                var findStub = sinon.stub(search, 'findTagForSearchTerm');
                var field = search.down('textfield');
                field.setValue('park');
                var firstTask = search.typeDelayTask;
                var cancelSpy = sinon.spy(firstTask, 'cancel');
                field.setValue('parki');
                expect(cancelSpy.calledOnce).to.be(true);
                expect(search.typeDelayTask).to.not.be(firstTask);
                expect(search.searchTerm).to.be('parki');
                search.typeDelayTask.cancel();
                expect(findStub.called).to.be(false);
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
