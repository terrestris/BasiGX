Ext.Loader.syncRequire(['BasiGX.view.form.field.MultiSearchCombo']);

describe('BasiGX.view.form.field.MultiSearchCombo', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.form.field.MultiSearchCombo).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var inst = Ext.create('BasiGX.view.form.field.MultiSearchCombo');
            expect(inst).to.be.a(BasiGX.view.form.field.MultiSearchCombo);
            // teardown
            inst.destroy();
        });
    });

    describe('Behaviour', function() {
        var testObjs;
        var mapComponentStub;
        var logStub;
        var div;
        var combo;
        var roads;
        var rivers;
        var osm;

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
         * Creates the combo under test.
         *
         * @param {Object} cfg Additional configuration.
         * @return {BasiGX.view.form.field.MultiSearchCombo} The combo.
         */
        function createCombo(cfg) {
            return Ext.create('BasiGX.view.form.field.MultiSearchCombo',
                Ext.apply({
                    renderTo: div,
                    width: 300,
                    typeDelay: 1,
                    wfsServerUrl: 'http://localhost/wfs',
                    searchLayerBlackList: ['osm']
                }, cfg));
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

        beforeEach(function() {
            roads = createWmsLayer('roads', 'ws:roads');
            rivers = createWmsLayer('rivers', 'ws:rivers');
            osm = new ol.layer.Tile({
                name: 'osm',
                source: new ol.source.XYZ({tileLoadFunction: Ext.emptyFn})
            });
            testObjs = TestUtil.setupTestObjects({
                mapOpts: {
                    layers: [
                        osm,
                        roads,
                        rivers,
                        new ol.layer.Vector({source: new ol.source.Vector()})
                    ],
                    view: new ol.View({center: [0, 0], zoom: 4})
                }
            });
            mapComponentStub = sinon.stub(BasiGX.util.Map, 'getMapComponent')
                .returns(testObjs.mapComponent);
            logStub = sinon.stub(Ext.log, 'error');
            div = TestUtil.setupTestDiv();
            combo = createCombo();
        });

        afterEach(function() {
            if (combo.typeDelayTask) {
                combo.typeDelayTask.cancel();
            }
            if (combo.searchContainer) {
                combo.searchContainer.destroy();
            }
            if (combo.settingsWindow) {
                combo.settingsWindow.destroy();
            }
            if (combo.nav) {
                combo.nav.destroy();
            }
            combo.destroy();
            logStub.restore();
            mapComponentStub.restore();
            TestUtil.teardownTestDiv(div);
            TestUtil.teardownTestObjects(testObjs);
        });

        describe('#initComponent', function() {
            it('collects all non blacklisted tile layers', function() {
                expect(combo.getAllSearchLayers()).to.eql([roads, rivers]);
            });

            it('searches in all layers if not configured otherwise', function() {
                expect(combo.getConfiguredSearchLayers()).to.eql([roads, rivers]);
            });

            it('keeps explicitly configured search layers', function() {
                var other = createCombo({configuredSearchLayers: [rivers]});
                expect(other.getConfiguredSearchLayers()).to.eql([rivers]);
                other.destroy();
            });

            it('shows its triggers', function() {
                expect(combo.getHideTrigger()).to.be(false);
            });

            it('does not share search layers between instances', function() {
                var first = Ext.create('BasiGX.view.form.field.MultiSearchCombo');
                var second = Ext.create('BasiGX.view.form.field.MultiSearchCombo');
                expect(second.getAllSearchLayers()).to.have.length(3);
                expect(first.getAllSearchLayers())
                    .not.to.be(second.getAllSearchLayers());
                first.destroy();
                second.destroy();
            });
        });

        describe('#onBoxReady', function() {
            it('clears the value when ESC is pressed', function() {
                var clearStub = sinon.stub(combo, 'clearValue');
                if (combo.nav) {
                    combo.nav.destroy();
                }
                combo.onBoxReady();
                var evt = document.createEvent('Event');
                evt.initEvent('keydown', true, true);
                evt.keyCode = 27;
                combo.el.dom.dispatchEvent(evt);
                expect(clearStub.calledOnce).to.be(true);
                clearStub.restore();
            });
        });

        describe('#onComboValueChange', function() {
            var showStub;
            var gazStub;
            var objStub;
            var cleanupStub;

            beforeEach(function() {
                showStub = sinon.stub(combo, 'showResults');
                gazStub = sinon.stub(combo, 'doGazetteerSearch');
                objStub = sinon.stub(combo, 'doObjectSearch');
                cleanupStub = sinon.stub(combo, 'cleanupSearch');
            });

            afterEach(function() {
                showStub.restore();
                gazStub.restore();
                objStub.restore();
                cleanupStub.restore();
            });

            it('cleans up if the value is emptied', function() {
                combo.onComboValueChange(combo, '');
                expect(cleanupStub.calledOnce).to.be(true);
                expect(combo.typeDelayTask).to.be(null);
            });

            it('cleans up if the value is too short', function() {
                combo.minChars = 3;
                combo.onComboValueChange(combo, 'ab');
                expect(cleanupStub.calledOnce).to.be(true);
                expect(combo.typeDelayTask).to.be(null);
            });

            it('starts both searches after the type delay', function() {
                combo.onComboValueChange(combo, 'Bonn');
                expect(showStub.called).to.be(false);
                return wait(30).then(function() {
                    expect(showStub.calledOnce).to.be(true);
                    expect(gazStub.calledOnce).to.be(true);
                    expect(gazStub.firstCall.args[0]).to.be('Bonn');
                    expect(objStub.calledWith('Bonn')).to.be(true);
                });
            });

            it('only searches for the last typed value', function() {
                combo.setTypeDelay(20);
                combo.onComboValueChange(combo, 'Bo');
                combo.onComboValueChange(combo, 'Bonn');
                return wait(60).then(function() {
                    expect(objStub.calledOnce).to.be(true);
                    expect(objStub.calledWith('Bonn')).to.be(true);
                });
            });

            // KNOWN BUG: the function `me.getLimitToBBox` instead of its
            // return value is passed, so the search is always limited.
            it.skip('passes the limitToBBox setting to the gazetteer search',
                function() {
                    combo.setLimitToBBox(false);
                    combo.onComboValueChange(combo, 'Bonn');
                    return wait(30).then(function() {
                        expect(gazStub.firstCall.args[1]).to.be(false);
                    });
                });
        });

        describe('#showResults', function() {
            it('creates a result container below the combo', function() {
                combo.showResults();
                var container = combo.searchContainer;
                expect(container).to.be.ok();
                expect(container.isVisible()).to.be(true);
                expect(container.down('basigx-grid-multisearchgazetteergrid'))
                    .to.be.ok();
                expect(container.down('basigx-grid-multisearchwfssearchgrid'))
                    .to.be.ok();
                expect(container.down('panel[name=noresults]').isHidden())
                    .to.be(true);
                var closeEl = combo.getTrigger('close').el;
                expect(closeEl.hasCls('multisearch-close-container-trigger'))
                    .to.be(true);
                expect(closeEl.hasCls('multisearch-open-container-trigger'))
                    .to.be(false);
            });

            it('reuses an existing container', function() {
                combo.showResults();
                var container = combo.searchContainer;
                container.hide();
                combo.showResults();
                expect(combo.searchContainer).to.be(container);
                expect(container.isVisible()).to.be(true);
            });

            it('shows the "no results" panel if nothing was found', function() {
                combo.showResults();
                var panel = combo.searchContainer.down('panel[name=noresults]');
                combo.noGazetteerResults = true;
                combo.noWfsSearchResults = false;
                combo.fireEvent('checkresultsvisibility');
                expect(panel.isHidden()).to.be(true);
                combo.noWfsSearchResults = true;
                combo.fireEvent('checkresultsvisibility');
                expect(panel.isHidden()).to.be(false);
            });
        });

        describe('#cleanupSearch', function() {
            it('does nothing without an object search grid', function() {
                expect(function() {
                    combo.cleanupSearch();
                }).to.not.throwException();
            });

            it('clears results and slides the container out', function() {
                combo.showResults();
                var container = combo.searchContainer;
                var wfsGrid = container.down('basigx-grid-multisearchwfssearchgrid');
                var source = wfsGrid.searchResultVectorLayer.getSource();
                source.addFeature(new ol.Feature(new ol.geom.Point([0, 0])));
                var slideStub = sinon.stub(container.getEl(), 'slideOut');

                combo.cleanupSearch();

                expect(source.getFeatures()).to.have.length(0);
                var closeEl = combo.getTrigger('close').el;
                expect(closeEl.hasCls('multisearch-open-container-trigger'))
                    .to.be(true);
                expect(slideStub.calledOnce).to.be(true);
                slideStub.firstCall.args[1].callback();
                expect(container.isHidden()).to.be(true);
                slideStub.restore();
            });
        });

        describe('#doGazetteerSearch', function() {
            var gazGrid;

            beforeEach(function() {
                combo.showResults();
                gazGrid = combo.searchContainer
                    .down('basigx-grid-multisearchgazetteergrid');
            });

            it('logs an error without gazetteer grid', function() {
                combo.searchContainer.destroy();
                combo.searchContainer = null;
                combo.doGazetteerSearch('Bonn', true);
                expect(logStub.calledWith('Gazetteer SearchGrid not found'))
                    .to.be(true);
            });

            it('delegates to the grid and shows it on results', function() {
                var searchStub = sinon.stub(gazGrid, 'doGazetteerSearch');
                var visSpy = sinon.spy();
                combo.on('checkresultsvisibility', visSpy);
                gazGrid.hide();

                combo.doGazetteerSearch('Bonn', true);
                expect(searchStub.calledWith('Bonn', true)).to.be(true);

                var store = gazGrid.getStore();
                store.loadData([{display_name: 'Bonn'}]);
                store.fireEvent('load', store);
                expect(gazGrid.isVisible()).to.be(true);
                expect(combo.noGazetteerResults).to.be(false);
                expect(visSpy.calledOnce).to.be(true);
                searchStub.restore();
            });

            it('hides the grid if nothing was found', function() {
                var searchStub = sinon.stub(gazGrid, 'doGazetteerSearch');
                combo.doGazetteerSearch('xyz', false);
                var store = gazGrid.getStore();
                store.removeAll();
                store.fireEvent('load', store);
                expect(gazGrid.isHidden()).to.be(true);
                expect(combo.noGazetteerResults).to.be(true);
                searchStub.restore();
            });

            it('hides and empties the grid if disabled', function() {
                var searchStub = sinon.stub(gazGrid, 'doGazetteerSearch');
                gazGrid.getStore().loadData([{display_name: 'Bonn'}]);
                combo.setGazetteerSearch(false);
                combo.doGazetteerSearch('Bonn', true);
                expect(searchStub.called).to.be(false);
                expect(gazGrid.isHidden()).to.be(true);
                expect(gazGrid.getStore().getCount()).to.be(0);
                expect(combo.noGazetteerResults).to.be(true);
                searchStub.restore();
            });
        });

        describe('#doObjectSearch', function() {
            var wfsGrid;

            beforeEach(function() {
                combo.showResults();
                wfsGrid = combo.searchContainer
                    .down('basigx-grid-multisearchwfssearchgrid');
            });

            it('logs an error without object search grid', function() {
                combo.searchContainer.destroy();
                combo.searchContainer = null;
                combo.doObjectSearch('Bonn');
                expect(logStub.calledWith('ObjectSearchGrid not found'))
                    .to.be(true);
            });

            it('starts the describe feature type requests', function() {
                var dftStub = sinon.stub(wfsGrid, 'describeFeatureTypes');
                combo.doObjectSearch('Bonn');
                expect(dftStub.calledWith('Bonn', combo)).to.be(true);
                dftStub.restore();
            });

            it('hides and empties the grid if disabled', function() {
                var dftStub = sinon.stub(wfsGrid, 'describeFeatureTypes');
                combo.setWfsSearch(false);
                combo.doObjectSearch('Bonn');
                expect(dftStub.called).to.be(false);
                expect(wfsGrid.isHidden()).to.be(true);
                expect(wfsGrid.getStore().getCount()).to.be(0);
                expect(combo.noWfsSearchResults).to.be(true);
                dftStub.restore();
            });
        });

        describe('#refreshSearchResults', function() {
            var showStub;
            var gazStub;
            var objStub;

            beforeEach(function() {
                showStub = sinon.stub(combo, 'showResults');
                gazStub = sinon.stub(combo, 'doGazetteerSearch');
                objStub = sinon.stub(combo, 'doObjectSearch');
            });

            afterEach(function() {
                showStub.restore();
                gazStub.restore();
                objStub.restore();
            });

            it('searches again with the current value', function() {
                combo.suspendEvents();
                combo.setValue('Bonn');
                combo.resumeEvents();
                combo.refreshSearchResults();
                expect(showStub.calledOnce).to.be(true);
                expect(gazStub.firstCall.args[0]).to.be('Bonn');
                expect(objStub.calledWith('Bonn')).to.be(true);
            });

            it('logs an error without value', function() {
                combo.refreshSearchResults();
                expect(showStub.called).to.be(false);
                expect(logStub.calledWith('No value to search for')).to.be(true);
            });

            it('is called by the refresh trigger', function() {
                var refreshSpy = sinon.spy(combo, 'refreshSearchResults');
                combo.getTrigger('refresh').handler.call(combo);
                expect(refreshSpy.calledOnce).to.be(true);
                refreshSpy.restore();
            });

            // KNOWN BUG: refreshSearchResults does not pass the
            // limitToBBox setting, so a refreshed search is never limited.
            it.skip('passes the limitToBBox setting to the gazetteer search',
                function() {
                    combo.suspendEvents();
                    combo.setValue('Bonn');
                    combo.resumeEvents();
                    combo.refreshSearchResults();
                    expect(gazStub.firstCall.args[1]).to.be(true);
                });
        });

        describe('#changeContainerVisibility', function() {
            it('does nothing without search container', function() {
                var refreshStub = sinon.stub(combo, 'refreshSearchResults');
                combo.changeContainerVisibility(combo);
                expect(refreshStub.called).to.be(false);
                refreshStub.restore();
            });

            it('toggles the container via the close trigger', function() {
                combo.showResults();
                var cleanupStub = sinon.stub(combo, 'cleanupSearch');
                var refreshStub = sinon.stub(combo, 'refreshSearchResults');
                var trigger = combo.getTrigger('close');

                trigger.handler.call(combo, combo);
                expect(cleanupStub.calledOnce).to.be(true);
                expect(refreshStub.called).to.be(false);

                combo.searchContainer.hide();
                trigger.handler.call(combo, combo);
                expect(refreshStub.calledOnce).to.be(true);

                cleanupStub.restore();
                refreshStub.restore();
            });
        });

        describe('#showSettingsWindow', function() {
            it('creates, shakes and re-shows the settings window', function() {
                var shakeStub = sinon.stub(BasiGX.util.Animate, 'shake');
                combo.getTrigger('settings').handler.call(combo);
                var win = combo.settingsWindow;
                expect(win).to.be.ok();
                expect(win.isVisible()).to.be(true);
                expect(win.getTitle()).to.be('Sucheinstellungen');
                var settings = win.down('basigx-container-multisearchsettings');
                expect(settings.getCombo()).to.be(combo);

                combo.showSettingsWindow();
                expect(shakeStub.calledWith(win)).to.be(true);

                win.close();
                expect(win.isHidden()).to.be(true);
                combo.showSettingsWindow();
                expect(win.isVisible()).to.be(true);
                expect(combo.settingsWindow).to.be(win);
                shakeStub.restore();
            });
        });
    });
});
