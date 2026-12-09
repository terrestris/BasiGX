Ext.Loader.syncRequire(['BasiGX.view.panel.FontSymbolPool']);

describe('BasiGX.view.panel.FontSymbolPool', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.panel.FontSymbolPool).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var cfg = {
                geoserverFontListUrl: '/resources/font-mockup/fonts.json'
            };
            var inst = Ext.create('BasiGX.view.panel.FontSymbolPool', cfg);
            expect(inst).to.be.a(BasiGX.view.panel.FontSymbolPool);
            // teardown
            inst.destroy();
        });
    });

    describe('Behaviour', function() {
        var pool;
        var loadStub;
        var onGlyphSelected;

        beforeEach(function() {
            loadStub = sinon.stub(Ext.data.Store.prototype, 'load');
            onGlyphSelected = sinon.spy();
            pool = Ext.create('BasiGX.view.panel.FontSymbolPool', {
                geoserverFontListUrl: '/resources/font-mockup/fonts.json',
                geoserverFontUrl: '/geoserver/fonts',
                onGlyphSelected: onGlyphSelected
            });
        });

        afterEach(function() {
            if (!pool.destroyed) {
                pool.destroy();
            }
            loadStub.restore();
        });

        it('loads the font list into the combo', function() {
            var store = pool.down('combo').getStore();
            expect(store.getProxy().getUrl()).to.be(
                '/resources/font-mockup/fonts.json');
            expect(loadStub.called).to.be(true);
        });

        describe('#fontSelected', function() {
            var combo;
            var requestStub;
            var selectedStub;

            beforeEach(function() {
                combo = pool.down('combo');
                requestStub = sinon.stub(Ext.Ajax, 'request');
                selectedStub = sinon.stub(combo, 'getSelectedRecord');
            });

            afterEach(function() {
                requestStub.restore();
                selectedStub.restore();
            });

            it('requests the selected font as binary', function() {
                selectedStub.returns(Ext.create('Ext.data.Model', {
                    name: 'humpty.ttf',
                    link: {href: 'http://example.com/humpty.ttf'}
                }));
                pool.fontSelected.call(combo, combo, 'humpty.ttf');
                expect(pool.getSelectedFontName()).to.be('humpty.ttf');
                expect(requestStub.calledOnce).to.be(true);
                var opts = requestStub.firstCall.args[0];
                expect(opts.binary).to.be(true);
                expect(opts.url).to.be('/geoserver/fonts');
                expect(opts.params).to.eql({fontName: 'humpty.ttf'});
            });

            it('renders the symbols of the loaded font', function() {
                selectedStub.returns(Ext.create('Ext.data.Model', {
                    link: {href: 'http://example.com/humpty.ttf'}
                }));
                var urlStub = sinon.stub(window.URL, 'createObjectURL')
                    .returns('blob:font');
                var renderStub = sinon.stub(pool, 'renderSymbols');
                pool.fontSelected.call(combo, combo, 'humpty.ttf');
                var opts = requestStub.firstCall.args[0];
                opts.success.call(opts.scope, {
                    responseBytes: new Uint8Array([1, 2, 3])
                });
                expect(urlStub.calledOnce).to.be(true);
                expect(urlStub.firstCall.args[0]).to.be.a(window.Blob);
                expect(pool.getFontBlobUrl()).to.be('blob:font');
                expect(renderStub.calledOnce).to.be(true);
                renderStub.restore();
                urlStub.restore();
            });

            it('shows a toast if loading the font fails', function() {
                selectedStub.returns(Ext.create('Ext.data.Model', {
                    link: {href: 'http://example.com/humpty.ttf'}
                }));
                var toastStub = sinon.stub(Ext, 'toast');
                pool.fontSelected.call(combo, combo, 'humpty.ttf');
                requestStub.firstCall.args[0].failure();
                expect(toastStub.calledOnce).to.be(true);
                toastStub.restore();
            });

            it('does not request fonts without a link', function() {
                selectedStub.returns(Ext.create('Ext.data.Model', {
                    link: {}
                }));
                pool.fontSelected.call(combo, combo, 'humpty.ttf');
                expect(requestStub.called).to.be(false);
            });
        });

        describe('#renderSymbols', function() {
            it('adds a glyph inspector for the font blob', function() {
                pool.setFontBlobUrl('blob:font');
                pool.renderSymbols();
                var inspectors = pool.query('basigx-panel-ttfglyphinspector');
                expect(inspectors.length).to.be(1);
                expect(inspectors[0].fontSrc).to.be('blob:font');
            });

            it('replaces a previous glyph inspector', function() {
                pool.setFontBlobUrl('blob:font1');
                pool.renderSymbols();
                pool.setFontBlobUrl('blob:font2');
                pool.renderSymbols();
                var inspectors = pool.query('basigx-panel-ttfglyphinspector');
                expect(inspectors.length).to.be(1);
                expect(inspectors[0].fontSrc).to.be('blob:font2');
            });

            it('passes selected glyphs to the callback', function() {
                pool.setFontBlobUrl('blob:font');
                pool.renderSymbols();
                pool.down('basigx-panel-ttfglyphinspector').fireEvent(
                    'glyphSelected', 'ttf://Humpty#0x0041');
                expect(onGlyphSelected.calledOnce).to.be(true);
                expect(onGlyphSelected.firstCall.thisValue).to.be(pool);
                expect(onGlyphSelected.firstCall.args[0]).to.be(
                    'ttf://Humpty#0x0041');
            });
        });

        describe('#onCloseButtonClick', function() {
            it('closes the parent window', function() {
                var win = Ext.create('Ext.window.Window', {items: [pool]});
                win.show();
                pool.onCloseButtonClick();
                expect(win.destroyed).to.be(true);
            });

            it('does nothing without a window', function() {
                pool.onCloseButtonClick();
                expect(pool.destroyed).to.not.be(true);
            });
        });
    });
});
