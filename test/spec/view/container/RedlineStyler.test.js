Ext.Loader.syncRequire([
    'BasiGX.view.container.RedlineStyler',
    'BasiGX.view.container.Redlining'
]);

describe('BasiGX.view.container.RedlineStyler', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.container.RedlineStyler).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var inst = Ext.create('BasiGX.view.container.RedlineStyler');
            expect(inst).to.be.a(BasiGX.view.container.RedlineStyler);
            // teardown
            inst.destroy();
        });

        it('has no fieldsets without configured styles', function() {
            var inst = Ext.create('BasiGX.view.container.RedlineStyler');
            expect(inst.down('fieldset')).to.be(null);
            inst.destroy();
        });
    });

    describe('with a redlining container', function() {
        var testObjs;
        var mapStub;
        var redlining;
        var layer;
        var div;
        var styler;

        /**
         * Creates and renders a redline styler for the test redlining.
         *
         * @param {Object} cfg Additional configuration for the styler.
         * @return {BasiGX.view.container.RedlineStyler} The rendered styler.
         */
        function createStyler(cfg) {
            styler = Ext.create('BasiGX.view.container.RedlineStyler', Ext.apply({
                redliningVectorLayer: layer,
                redlinePointStyle: redlining.getRedlinePointStyle(),
                redlineLineStringStyle: redlining.getRedlineLineStringStyle(),
                redlinePolygonStyle: redlining.getRedlinePolygonStyle(),
                backendUrls: {
                    pictureList: {url: 'resources/pictures/list.json'},
                    pictureSrc: {url: 'resources/pictures/'}
                },
                renderTo: div
            }, cfg));
            return styler;
        }

        beforeEach(function() {
            testObjs = TestUtil.setupTestObjects();
            mapStub = sinon.stub(BasiGX.util.Map, 'getMapComponent')
                .returns(testObjs.mapComponent);
            redlining = Ext.create('BasiGX.view.container.Redlining');
            layer = redlining.redliningVectorLayer;
            div = TestUtil.setupTestDiv();
        });

        afterEach(function() {
            if (styler) {
                styler.destroy();
                styler = null;
            }
            redlining.destroy();
            mapStub.restore();
            TestUtil.teardownTestDiv(div);
            TestUtil.teardownTestObjects(testObjs);
        });

        describe('initial field values', function() {
            it('reads radius, stroke and colors of circle styles', function() {
                createStyler({
                    redlinePointStyle: new ol.style.Style({
                        image: new ol.style.Circle({
                            radius: 12,
                            fill: new ol.style.Fill({
                                color: 'rgba(255,0,0,0.5)'
                            }),
                            stroke: new ol.style.Stroke({
                                color: 'rgba(0,0,255,1)',
                                width: 3
                            })
                        })
                    })
                });
                expect(styler.down('numberfield[name=pointradius]').getValue())
                    .to.be(12);
                expect(styler.down('numberfield[name=pointstrokewidth]')
                    .getValue()).to.be(3);
                var strokeBtn = styler.down('colorbutton[name=pointstrokecolor]');
                var fillBtn = styler.down('colorbutton[name=pointfillcolor]');
                expect(strokeBtn.getValue().toLowerCase()).to.be('0000ffff');
                expect(fillBtn.getValue().toLowerCase()).to.be('ff000080');
            });

            it('uses defaults for a circle without fill and stroke', function() {
                createStyler({
                    redlinePointStyle: new ol.style.Style({
                        image: new ol.style.Circle({radius: 4})
                    })
                });
                expect(styler.down('numberfield[name=pointradius]').getValue())
                    .to.be(4);
                expect(styler.down('numberfield[name=pointstrokewidth]')
                    .getValue()).to.be(0);
            });

            it('reads the scale of icon styles', function() {
                createStyler({
                    redlinePointStyle: new ol.style.Style({
                        image: new ol.style.Icon({
                            src: 'resources/pictures/1',
                            anchor: [0.2, 0.4],
                            scale: 1.5
                        })
                    })
                });
                expect(styler.down('slider[name=iconscale]').getValue())
                    .to.be(150);
            });

            it('converts rgba colors of line and polygon styles', function() {
                createStyler({
                    redlineLineStringStyle: new ol.style.Style({
                        stroke: new ol.style.Stroke({
                            color: 'rgba(0,255,0,1)',
                            width: 4
                        })
                    }),
                    redlinePolygonStyle: new ol.style.Style({
                        stroke: new ol.style.Stroke({
                            color: 'rgba(0,0,0,1)',
                            width: 5
                        }),
                        fill: new ol.style.Fill({color: 'rgba(255,255,255,0)'})
                    })
                });
                var lineFs = styler.down('fieldset[name=linestringstyle]');
                var polyFs = styler.down('fieldset[name=polygonstyle]');
                expect(lineFs.down('numberfield').getValue()).to.be(4);
                expect(lineFs.down('colorbutton').getValue().toLowerCase())
                    .to.be('00ff00ff');
                expect(polyFs.down('numberfield').getValue()).to.be(5);
                var polyBtns = polyFs.query('colorbutton');
                expect(polyBtns[0].getValue().toLowerCase()).to.be('000000ff');
                expect(polyBtns[1].getValue().toLowerCase()).to.be('ffffff00');
            });
        });

        describe('#updateStyle', function() {
            it('applies point changes to styler, redlining and preview',
                function() {
                    createStyler();
                    var setStyleSpy = sinon.spy(layer, 'setStyle');
                    styler.updateStyle({radius: 20});
                    var style = styler.getRedlinePointStyle();
                    expect(style.getImage().getRadius()).to.be(20);
                    expect(redlining.getRedlinePointStyle()).to.be(style);
                    var renderer = styler.down(
                        'gx_renderer[name=pointRenderPreview]');
                    expect(renderer.getSymbolizers()).to.be(style);
                    expect(setStyleSpy.calledOnce).to.be(true);
                    setStyleSpy.restore();
                });

            it('applies line changes', function() {
                createStyler();
                styler.updateStyle(null, {strokewidth: 7});
                var style = styler.getRedlineLineStringStyle();
                expect(style.getStroke().getWidth()).to.be(7);
                expect(redlining.getRedlineLineStringStyle()).to.be(style);
            });

            it('applies polygon changes', function() {
                createStyler();
                styler.updateStyle(null, null, {fillcolor: 'rgba(1,2,3,1)'});
                var style = styler.getRedlinePolygonStyle();
                expect(style.getFill().getColor()).to.be('rgba(1,2,3,1)');
                expect(redlining.getRedlinePolygonStyle()).to.be(style);
            });

            it('is called when the fields change', function() {
                createStyler();
                var spy = sinon.spy(styler, 'updateStyle');
                styler.down('numberfield[name=pointradius]').setValue(9);
                expect(spy.lastCall.args[0]).to.eql({radius: 9});
                styler.down('numberfield[name=pointstrokewidth]').setValue(4);
                expect(spy.lastCall.args[0]).to.eql({strokewidth: 4});
                styler.down('colorbutton[name=pointstrokecolor]')
                    .setValue('FF0000FF');
                expect(spy.lastCall.args[0]).to.eql({
                    strokecolor: 'rgba(255,0,0,1)'
                });
                styler.down('colorbutton[name=pointfillcolor]')
                    .setValue('00FF00FF');
                expect(spy.lastCall.args[0]).to.eql({
                    fillcolor: 'rgba(0,255,0,1)'
                });

                var lineFs = styler.down('fieldset[name=linestringstyle]');
                lineFs.down('numberfield').setValue(6);
                expect(spy.lastCall.args).to.eql([null, {strokewidth: 6}]);
                lineFs.down('colorbutton').setValue('0000FFFF');
                expect(spy.lastCall.args).to.eql([null, {
                    strokecolor: 'rgba(0,0,255,1)'
                }]);

                var polyFs = styler.down('fieldset[name=polygonstyle]');
                polyFs.down('numberfield').setValue(8);
                expect(spy.lastCall.args).to.eql([null, null, {
                    strokewidth: 8
                }]);
                var polyBtns = polyFs.query('colorbutton');
                polyBtns[0].setValue('111111FF');
                expect(spy.lastCall.args).to.eql([null, null, {
                    strokecolor: 'rgba(17,17,17,1)'
                }]);
                polyBtns[1].setValue('222222FF');
                expect(spy.lastCall.args).to.eql([null, null, {
                    fillcolor: 'rgba(34,34,34,1)'
                }]);
                spy.restore();
            });
        });

        describe('style generation', function() {
            beforeEach(function() {
                createStyler();
            });

            it('merges point changes with the old circle', function() {
                var oldStyle = new ol.style.Style({
                    image: new ol.style.Circle({
                        radius: 3,
                        fill: new ol.style.Fill({color: 'blue'}),
                        stroke: new ol.style.Stroke({color: 'red', width: 5})
                    })
                });
                var style = styler.generatePointStyle(oldStyle, {radius: 8});
                var image = style.getImage();
                expect(image.getRadius()).to.be(8);
                expect(image.getFill().getColor()).to.be('blue');
                expect(image.getStroke().getColor()).to.be('red');
                expect(image.getStroke().getWidth()).to.be(5);
                expect(style.getText()).to.be.an(ol.style.Text);
            });

            it('creates a circle with fallbacks from an icon style', function() {
                var oldStyle = new ol.style.Style({
                    image: new ol.style.Icon({src: 'resources/pictures/1'})
                });
                var style = styler.generatePointStyle(oldStyle, {
                    fillcolor: 'yellow'
                });
                var image = style.getImage();
                expect(image).to.be.an(ol.style.Circle);
                expect(image.getRadius()).to.be(7);
                expect(image.getFill().getColor()).to.be('yellow');
                expect(image.getStroke().getColor()).to.be('#ffcc33');
                expect(image.getStroke().getWidth()).to.be(2);
            });

            it('keeps the old image and text without changes', function() {
                var text = new ol.style.Text({text: 'foo'});
                var icon = new ol.style.Icon({src: 'resources/pictures/1'});
                var oldStyle = new ol.style.Style({image: icon, text: text});
                var style = styler.generatePointStyle(oldStyle, {});
                expect(style.getImage()).to.be(icon);
                expect(style.getText()).to.be(text);
            });

            it('merges linestring styles', function() {
                var stroke = new ol.style.Stroke({color: 'red', width: 2});
                var oldStyle = new ol.style.Style({stroke: stroke});
                var changedColor = styler.generateLineStringStyle(oldStyle, {
                    strokecolor: 'blue'
                });
                expect(changedColor.getStroke().getColor()).to.be('blue');
                expect(changedColor.getStroke().getWidth()).to.be(2);
                var changedWidth = styler.generateLineStringStyle(oldStyle, {
                    strokewidth: 9
                });
                expect(changedWidth.getStroke().getColor()).to.be('red');
                expect(changedWidth.getStroke().getWidth()).to.be(9);
                var unchanged = styler.generateLineStringStyle(oldStyle, {});
                expect(unchanged.getStroke()).to.be(stroke);
            });

            it('merges polygon styles', function() {
                var stroke = new ol.style.Stroke({color: 'red', width: 2});
                var fill = new ol.style.Fill({color: 'green'});
                var oldStyle = new ol.style.Style({stroke: stroke, fill: fill});
                var unchanged = styler.generatePolygonStyle(oldStyle, {});
                expect(unchanged.getStroke()).to.be(stroke);
                expect(unchanged.getFill()).to.be(fill);
                var changed = styler.generatePolygonStyle(oldStyle, {
                    strokecolor: 'blue'
                });
                expect(changed.getStroke().getColor()).to.be('blue');
                expect(changed.getStroke().getWidth()).to.be(2);
                var changedWidth = styler.generatePolygonStyle(oldStyle, {
                    strokewidth: 4
                });
                expect(changedWidth.getStroke().getColor()).to.be('red');
                expect(changedWidth.getStroke().getWidth()).to.be(4);
            });
        });

        describe('icon styles', function() {
            /**
             * Activates the graphic tab, so that the sliders get rendered.
             */
            function showGraphicTab() {
                styler.down('fieldset[name=pointstyle] tabpanel').setActiveTab(
                    styler.down('panel[name=pointgraphic]'));
            }

            it('ignores slider changes for non-icon styles', function() {
                createStyler();
                showGraphicTab();
                var spy = sinon.spy(styler, 'changeIconStyle');
                var before = styler.getRedlinePointStyle();
                styler.down('slider[name=xoffset]').setValue(10);
                expect(spy.calledOnce).to.be(true);
                expect(styler.getRedlinePointStyle()).to.be(before);
                spy.restore();
            });

            it('reads the image attributes from the sliders', function() {
                createStyler();
                styler.down('slider[name=xoffset]').setValue(25);
                styler.down('slider[name=yoffset]').setValue(40);
                styler.down('slider[name=iconscale]').setValue(200);
                expect(styler.getImageAttributes()).to.eql([0.75, 0.4, 2]);
            });

            // KNOWN BUG: the `boxready` listeners of the point color buttons
            // call updateStyle({strokecolor/fillcolor}), which always creates
            // a circle, so a configured icon style is lost on rendering.
            it.skip('keeps a configured icon style when rendered', function() {
                createStyler({
                    redlinePointStyle: new ol.style.Style({
                        image: new ol.style.Icon({src: 'resources/pictures/1'})
                    })
                });
                expect(styler.getRedlinePointStyle().getImage())
                    .to.be.an(ol.style.Icon);
            });

            it('updates an icon style on slider changes', function() {
                createStyler();
                showGraphicTab();
                // set the icon after rendering, see the known bug above
                styler.setRedlinePointStyle(new ol.style.Style({
                    image: new ol.style.Icon({src: 'resources/pictures/1'})
                }));
                var setStyleSpy = sinon.spy(layer, 'setStyle');
                styler.down('slider[name=xoffset]').setValue(20);
                styler.down('slider[name=yoffset]').setValue(30);
                var style = styler.getRedlinePointStyle();
                var image = style.getImage();
                expect(image).to.be.an(ol.style.Icon);
                expect(image.getSrc()).to.contain('resources/pictures/1');
                expect(image.getScale()).to.be(1);
                expect(redlining.getRedlinePointStyle()).to.be(style);
                expect(styler.down('gx_renderer[name=pointRenderPreview]')
                    .getSymbolizers()).to.be(style);
                expect(setStyleSpy.called).to.be(true);
                setStyleSpy.restore();
            });
        });

        describe('#onChooseGraphicClick', function() {
            var urlStub;
            var toastStub;
            var win;

            beforeEach(function() {
                urlStub = sinon.stub(BasiGX.util.Url, 'getWebProjectBaseUrl')
                    .returns('/');
                toastStub = sinon.stub(Ext, 'toast');
                createStyler();
                styler.onChooseGraphicClick();
                win = Ext.ComponentQuery.query('window')
                    .filter(function(w) {
                        return !!w.down('basigx-panel-graphicpool');
                    })[0];
            });

            afterEach(function() {
                if (win && !win.destroyed) {
                    win.destroy();
                }
                toastStub.restore();
                urlStub.restore();
            });

            it('shows a window with a graphic pool', function() {
                expect(win).to.be.ok();
                expect(win.isVisible()).to.be(true);
                expect(win.getTitle()).to.be('Graphic Pool');
                var pool = win.down('basigx-panel-graphicpool');
                expect(pool.getUseCsrfToken()).to.be(true);
                expect(pool.getBackendUrls().pictureList).to.eql(
                    styler.getBackendUrls().pictureList);
            });

            it('applies the chosen picture as icon style', function() {
                var pool = win.down('basigx-panel-graphicpool');
                var rec = Ext.create('Ext.data.Model', {id: 2});
                pool.getOkClickCallbackFn()(rec);
                var style = styler.getRedlinePointStyle();
                var image = style.getImage();
                expect(image).to.be.an(ol.style.Icon);
                expect(image.getSrc()).to.contain('/resources/pictures/2');
                expect(image.getScale()).to.be(1);
                expect(redlining.getRedlinePointStyle()).to.be(style);
                expect(styler.down('gx_renderer[name=pointRenderPreview]')
                    .getSymbolizers()).to.be(style);
            });

            it('shows a toast after deleting a picture', function() {
                var pool = win.down('basigx-panel-graphicpool');
                pool.getDeleteClickCallbackFn()();
                expect(toastStub.calledOnce).to.be(true);
                expect(toastStub.firstCall.args[0]).to.contain('deleted');
            });
        });

        describe('state', function() {
            it('returns its styles as state', function() {
                createStyler();
                var state = styler.getState();
                expect(state.pointStyle).to.be(styler.getRedlinePointStyle());
                expect(state.lineStyle).to.be(
                    styler.getRedlineLineStringStyle());
                expect(state.polygonStyle).to.be(
                    styler.getRedlinePolygonStyle());
            });

            it('rebuilds the fieldsets when a state is set', function() {
                createStyler();
                var state = {
                    pointStyle: new ol.style.Style({
                        image: new ol.style.Circle({radius: 33})
                    }),
                    lineStyle: new ol.style.Style({
                        stroke: new ol.style.Stroke({color: '#ff0000', width: 11})
                    }),
                    polygonStyle: new ol.style.Style({
                        stroke: new ol.style.Stroke({color: '#ff0000', width: 12}),
                        fill: new ol.style.Fill({color: '#00ff00'})
                    })
                };
                styler.setState(state);
                // the rendered color buttons re-apply equivalent styles
                var point = redlining.getRedlinePointStyle();
                expect(styler.getRedlinePointStyle()).to.be(point);
                expect(point.getImage().getRadius()).to.be(33);
                var line = redlining.getRedlineLineStringStyle();
                expect(styler.getRedlineLineStringStyle()).to.be(line);
                expect(line.getStroke().getWidth()).to.be(11);
                var polygon = redlining.getRedlinePolygonStyle();
                expect(styler.getRedlinePolygonStyle()).to.be(polygon);
                expect(polygon.getStroke().getWidth()).to.be(12);
                var fieldsets = styler.query('> fieldset');
                expect(fieldsets.length).to.be(3);
                expect(fieldsets[0].name).to.be('pointstyle');
                expect(fieldsets[1].name).to.be('linestringstyle');
                expect(fieldsets[2].name).to.be('polygonstyle');
                expect(styler.down('numberfield[name=pointradius]').getValue())
                    .to.be(33);
                expect(fieldsets[1].down('numberfield').getValue()).to.be(11);
                expect(fieldsets[2].down('numberfield').getValue()).to.be(12);
            });

            it('activates the graphic tab for icon styles', function() {
                createStyler();
                styler.setState({
                    pointStyle: new ol.style.Style({
                        image: new ol.style.Icon({src: 'resources/pictures/1'})
                    })
                });
                var tabPanel = styler.down('fieldset[name=pointstyle]')
                    .down('tabpanel');
                expect(tabPanel.getActiveTab().name).to.be('pointgraphic');
            });
        });
    });
});
