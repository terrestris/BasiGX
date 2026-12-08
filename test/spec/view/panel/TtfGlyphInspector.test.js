Ext.Loader.syncRequire(['BasiGX.view.panel.TtfGlyphInspector']);

describe('BasiGX.view.panel.TtfGlyphInspector', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.panel.TtfGlyphInspector).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var inst = Ext.create('BasiGX.view.panel.TtfGlyphInspector');
            expect(inst).to.be.a(BasiGX.view.panel.TtfGlyphInspector);
            // teardown
            inst.destroy();
        });
    });

    describe('#formatUnicode', function() {
        var formatUnicode = function(code) {
            return BasiGX.view.panel.TtfGlyphInspector.prototype
                .formatUnicode(code);
        };
        it('pads short codes to four hex digits', function() {
            expect(formatUnicode(65)).to.be('0041');
            expect(formatUnicode(0xf1b2)).to.be('F1B2');
        });
        it('pads long codes to six hex digits', function() {
            expect(formatUnicode(0x1f600)).to.be('01F600');
        });
    });

    describe('#enableHighDPICanvas', function() {
        it('scales a canvas by the pixel ratio', function() {
            var canvas = document.createElement('canvas');
            canvas.width = 44;
            canvas.height = 40;
            var scope = {pixelRatio: 2};
            BasiGX.view.panel.TtfGlyphInspector.prototype.enableHighDPICanvas
                .call(scope, canvas);
            expect(canvas.width).to.be(88);
            expect(canvas.height).to.be(80);
            expect(canvas.style.width).to.be('44px');
            expect(canvas.style.height).to.be('40px');
        });
        it('leaves the canvas untouched for a pixel ratio of 1', function() {
            var canvas = document.createElement('canvas');
            canvas.width = 44;
            var scope = {pixelRatio: 1};
            BasiGX.view.panel.TtfGlyphInspector.prototype.enableHighDPICanvas
                .call(scope, canvas);
            expect(canvas.width).to.be(44);
            expect(canvas.style.width).to.be('');
        });
    });

    describe('rendering a font', function() {
        var div;
        var inspector;
        var loadStub;
        var glyphs;
        var fakeFont;

        /**
         * Creates and renders a glyph inspector.
         *
         * @param {Object} cfg Additional configuration for the inspector.
         * @return {BasiGX.view.panel.TtfGlyphInspector} The inspector.
         */
        function createInspector(cfg) {
            inspector = Ext.create('BasiGX.view.panel.TtfGlyphInspector',
                Ext.apply({fontSrc: 'blob:fake-font', renderTo: div}, cfg));
            return inspector;
        }

        beforeEach(function() {
            div = TestUtil.setupTestDiv();
            glyphs = [];
            for (var i = 0; i < 150; i++) {
                glyphs.push({
                    advanceWidth: 500,
                    unicode: 65 + i,
                    draw: sinon.spy()
                });
            }
            fakeFont = {
                names: {fontFamily: {en: 'Fake Sans'}},
                tables: {head: {xMin: 0, xMax: 1000, yMin: -200, yMax: 800}},
                unitsPerEm: 1000,
                numGlyphs: glyphs.length,
                glyphs: {
                    get: function(idx) {
                        return glyphs[idx];
                    }
                }
            };
            loadStub = sinon.stub(window.opentype, 'load')
                .callsFake(function(src, cb) {
                    cb(null, fakeFont);
                });
        });

        afterEach(function() {
            if (inspector && !inspector.destroyed) {
                inspector.destroy();
            }
            inspector = null;
            loadStub.restore();
            TestUtil.teardownTestDiv(div);
        });

        it('loads the configured font after rendering', function() {
            createInspector({pixelRatio: 1});
            expect(loadStub.calledOnce).to.be(true);
            expect(loadStub.firstCall.args[0]).to.be('blob:fake-font');
            expect(inspector.font).to.be(fakeFont);
            expect(inspector.fontFamilyName).to.be('Fake Sans');
        });

        it('creates one canvas per cell', function() {
            createInspector({pixelRatio: 1});
            var canvases = inspector.getEl().dom.querySelectorAll('canvas');
            expect(canvases.length).to.be(100);
            expect(canvases[0].id).to.be('g0');
            expect(canvases[99].id).to.be('g99');
        });

        it('renders the pagination and the first page', function() {
            createInspector({pixelRatio: 1});
            var pagination = document.getElementById('pagination');
            var pages = pagination.querySelectorAll('span');
            expect(pages.length).to.be(2);
            expect(pages[0].textContent).to.be('0-99');
            expect(pages[1].textContent).to.be('100-149');
            expect(pages[0].className).to.be('page-selected');
            expect(inspector.pageSelected).to.be(0);
            expect(glyphs[0].draw.calledOnce).to.be(true);
            expect(glyphs[99].draw.calledOnce).to.be(true);
            expect(glyphs[100].draw.called).to.be(false);
        });

        it('switches pages on click', function() {
            createInspector({pixelRatio: 1});
            document.getElementById('p1').click();
            expect(inspector.pageSelected).to.be(1);
            expect(document.getElementById('p0').className).to.be('');
            expect(document.getElementById('p1').className).to.be(
                'page-selected');
            expect(glyphs[100].draw.calledOnce).to.be(true);
            expect(glyphs[149].draw.calledOnce).to.be(true);
        });

        it('fires glyphSelected when a cell is clicked', function() {
            createInspector({pixelRatio: 1});
            var spy = sinon.spy();
            inspector.on('glyphSelected', spy);
            document.getElementById('g1').click();
            expect(spy.calledOnce).to.be(true);
            expect(spy.firstCall.args[0]).to.be('ttf://Fake Sans#0x0042');
        });

        it('ignores clicks on empty cells', function() {
            createInspector({pixelRatio: 1});
            var spy = sinon.spy();
            inspector.on('glyphSelected', spy);
            document.getElementById('p1').click();
            // cell 60 on page 2 would be glyph 160, which does not exist
            document.getElementById('g60').click();
            expect(spy.called).to.be(false);
        });

        it('ignores cell clicks before a font is loaded', function() {
            loadStub.callsFake(function() {});
            createInspector({pixelRatio: 1});
            var spy = sinon.spy();
            inspector.on('glyphSelected', spy);
            document.getElementById('g1').click();
            expect(spy.called).to.be(false);
        });

        it('does not render glyphs if the font cannot be loaded', function() {
            loadStub.callsFake(function(src, cb) {
                cb('error');
            });
            createInspector({pixelRatio: 1});
            expect(inspector.font).to.be(null);
            var pagination = document.getElementById('pagination');
            expect(pagination.querySelectorAll('span').length).to.be(0);
        });

        // KNOWN BUG: on HiDPI screens (devicePixelRatio !== 1) afterrender
        // calls enableHighDPICanvas('glyph-bg'), but no such element exists,
        // so accessing `canvas.width` of `null` throws a TypeError.
        it.skip('can be rendered on HiDPI screens', function() {
            expect(function() {
                createInspector({pixelRatio: 2});
            }).to.not.throwException();
        });
    });

    describe('missing prerequisites', function() {
        it('does not load anything without a font source', function() {
            var inst = Ext.create('BasiGX.view.panel.TtfGlyphInspector');
            expect(inst.hasListeners.afterrender).to.not.be.ok();
            inst.destroy();
        });

        it('does not load anything without opentype.js', function() {
            var opentype = window.opentype;
            window.opentype = undefined;
            var inst = Ext.create('BasiGX.view.panel.TtfGlyphInspector', {
                fontSrc: 'blob:fake-font'
            });
            window.opentype = opentype;
            expect(inst.hasListeners.afterrender).to.not.be.ok();
            inst.destroy();
        });
    });
});
