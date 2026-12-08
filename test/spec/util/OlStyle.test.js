Ext.Loader.syncRequire(['BasiGX.util.OlStyle']);

describe('BasiGX.util.OlStyle', function() {
    var util;
    var fill;
    var stroke;

    beforeEach(function() {
        util = BasiGX.util.OlStyle;
        fill = new ol.style.Fill({color: 'rgba(255,0,0,0.5)'});
        stroke = new ol.style.Stroke({
            color: '#0000ff',
            width: 3,
            lineDash: [4, 2],
            lineCap: 'square',
            lineJoin: 'bevel',
            miterLimit: 5
        });
    });

    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.util.OlStyle).to.not.be(undefined);
        });
    });

    describe('#readStyle', function() {
        it('returns undefined without input', function() {
            expect(util.readStyle()).to.be(undefined);
            expect(util.readStyle(null)).to.be(undefined);
        });
        it('creates a style with fill, stroke, text and zIndex', function() {
            var style = util.readStyle({
                fill: {color: 'red'},
                stroke: {color: 'blue', width: 2},
                text: {
                    text: 'label',
                    font: '12px sans-serif',
                    offsetX: 1,
                    offsetY: 2,
                    fill: {color: 'black'},
                    stroke: {color: 'white', width: 1}
                },
                zIndex: 5
            });
            expect(style).to.be.an(ol.style.Style);
            expect(style.getFill().getColor()).to.be('red');
            expect(style.getStroke().getWidth()).to.be(2);
            expect(style.getText().getText()).to.be('label');
            expect(style.getText().getFont()).to.be('12px sans-serif');
            expect(style.getText().getOffsetY()).to.be(2);
            expect(style.getText().getStroke().getColor()).to.be('white');
            expect(style.getZIndex()).to.be(5);
            expect(style.getImage()).to.not.be.ok();
        });
        it('creates a circle image', function() {
            var style = util.readStyle({
                image: {
                    type: 'circle',
                    radius: 7,
                    fill: {color: 'red'},
                    stroke: {color: 'blue', width: 1}
                }
            });
            var image = style.getImage();
            expect(image).to.be.an(ol.style.Circle);
            expect(image.getRadius()).to.be(7);
            expect(image.getFill().getColor()).to.be('red');
        });
        it('creates an icon image', function() {
            var style = util.readStyle({
                image: {
                    type: 'icon',
                    src: 'http://example.com/icon.png',
                    size: [10, 20],
                    anchor: [5, 20],
                    anchorXUnits: 'pixels',
                    anchorYUnits: 'pixels',
                    opacity: 0.5
                }
            });
            var image = style.getImage();
            expect(image).to.be.an(ol.style.Icon);
            expect(image.getSrc()).to.be('http://example.com/icon.png');
            expect(image.getSize()).to.eql([10, 20]);
            expect(image.getOpacity()).to.be(0.5);
        });
        it('creates a regular shape image', function() {
            var style = util.readStyle({
                image: {
                    type: 'regularShape',
                    points: 5,
                    radius: 10,
                    radius2: 4,
                    angle: 0.5,
                    fill: {color: 'red'}
                }
            });
            var image = style.getImage();
            expect(image).to.be.an(ol.style.RegularShape);
            expect(image.getPoints()).to.be(5);
            expect(image.getRadius2()).to.be(4);
            expect(image.getAngle()).to.be(0.5);
        });
        it('ignores unknown image types', function() {
            var style = util.readStyle({image: {type: 'unknown'}});
            expect(style.getImage()).to.not.be.ok();
        });
    });

    describe('#writeStyle', function() {
        it('returns undefined for anything but a style', function() {
            expect(util.writeStyle()).to.be(undefined);
            expect(util.writeStyle({})).to.be(undefined);
            expect(util.writeFillStyle('red')).to.be(undefined);
            expect(util.writeStrokeStyle({})).to.be(undefined);
            expect(util.writeTextStyle({})).to.be(undefined);
            expect(util.writeImageStyle({})).to.be(undefined);
            expect(util.writeCircleStyle(fill)).to.be(undefined);
            expect(util.writeIconStyle(fill)).to.be(undefined);
            expect(util.writeRegularShapeStyle(fill)).to.be(undefined);
        });
        it('writes fill, stroke, text and zIndex', function() {
            var obj = util.writeStyle(new ol.style.Style({
                fill: fill,
                stroke: stroke,
                text: new ol.style.Text({
                    text: 'label',
                    textAlign: 'left',
                    fill: fill
                }),
                zIndex: 3
            }));
            expect(obj.fill).to.eql({color: 'rgba(255,0,0,0.5)'});
            expect(obj.stroke).to.eql({
                color: '#0000ff',
                lineCap: 'square',
                lineJoin: 'bevel',
                lineDash: [4, 2],
                miterLimit: 5,
                width: 3
            });
            expect(obj.text.text).to.be('label');
            expect(obj.text.textAlign).to.be('left');
            expect(obj.text.fill).to.eql({color: 'rgba(255,0,0,0.5)'});
            expect(obj.zIndex).to.be(3);
            expect(obj.image).to.be(undefined);
        });
        it('writes circle images', function() {
            var obj = util.writeStyle(new ol.style.Style({
                image: new ol.style.Circle({
                    radius: 4,
                    fill: fill,
                    stroke: stroke
                })
            }));
            expect(obj.image.radius).to.be(4);
            expect(obj.image.fill).to.eql({color: 'rgba(255,0,0,0.5)'});
            expect(obj.image.stroke.width).to.be(3);
        });
        it('writes icon images', function() {
            var obj = util.writeStyle(new ol.style.Style({
                image: new ol.style.Icon({
                    src: 'http://example.com/icon.png',
                    size: [10, 20]
                })
            }));
            expect(obj.image.src).to.be('http://example.com/icon.png');
            expect(obj.image.size).to.eql([10, 20]);
            expect(obj.image.anchorXUnits).to.be('pixels');
        });
        it('writes regular shape images', function() {
            var obj = util.writeStyle(new ol.style.Style({
                image: new ol.style.RegularShape({
                    points: 3,
                    radius: 9,
                    fill: fill
                })
            }));
            expect(obj.image.points).to.be(3);
            expect(obj.image.radius).to.be(9);
            expect(obj.image.fill).to.eql({color: 'rgba(255,0,0,0.5)'});
        });
    });

    describe('Round trip', function() {
        /**
         * Writes and reads the passed style.
         *
         * @param {ol.style.Style} style The style.
         * @return {ol.style.Style} The style after writing and reading it.
         */
        function roundTrip(style) {
            var json = JSON.parse(JSON.stringify(util.writeStyle(style)));
            return util.readStyle(json);
        }

        it('keeps circle styles', function() {
            var got = roundTrip(new ol.style.Style({
                image: new ol.style.Circle({radius: 4, fill: fill})
            }));
            expect(got.getImage()).to.be.an(ol.style.Circle);
            expect(got.getImage().getRadius()).to.be(4);
            expect(got.getImage().getFill().getColor())
                .to.be('rgba(255,0,0,0.5)');
        });
        it('keeps icon styles', function() {
            var got = roundTrip(new ol.style.Style({
                image: new ol.style.Icon({
                    src: 'http://example.com/icon.png',
                    size: [10, 20]
                })
            }));
            expect(got.getImage()).to.be.an(ol.style.Icon);
            expect(got.getImage().getSrc())
                .to.be('http://example.com/icon.png');
        });
        it('keeps regular shape styles', function() {
            var got = roundTrip(new ol.style.Style({
                image: new ol.style.RegularShape({
                    points: 3,
                    radius: 9,
                    fill: fill
                })
            }));
            expect(got.getImage()).to.be.an(ol.style.RegularShape);
            expect(got.getImage().getPoints()).to.be(3);
        });
        it('keeps strokes and text', function() {
            var got = roundTrip(new ol.style.Style({
                stroke: stroke,
                text: new ol.style.Text({text: 'label', offsetX: 4})
            }));
            expect(got.getStroke().getLineDash()).to.eql([4, 2]);
            expect(got.getText().getText()).to.be('label');
            expect(got.getText().getOffsetX()).to.be(4);
        });
    });
});
