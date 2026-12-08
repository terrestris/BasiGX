Ext.Loader.syncRequire(['BasiGX.view.panel.GraphicPool']);

describe('BasiGX.view.panel.GraphicPool', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.panel.GraphicPool).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var old = BasiGX.util.Url.getWebProjectBaseUrl;
            BasiGX.util.Url.getWebProjectBaseUrl = function() {
                return '';
            }; // TODO the view/GraphicPool should be refactored!
            var cfg = {
                backendUrls: {
                    pictureList: {
                        url: '/resources/pictures/list.json'
                    },
                    pictureSrc: {
                        url: '/resources/pictures/'
                    }
                }
            };
            var inst = Ext.create('BasiGX.view.panel.GraphicPool', cfg);
            expect(inst).to.be.a(BasiGX.view.panel.GraphicPool);
            // teardown
            inst.destroy();
            BasiGX.util.Url.getWebProjectBaseUrl = old;
        });
    });

    describe('Behaviour', function() {
        var stubs;
        var pool;
        var backendUrls;

        /**
         * Creates a graphic pool with the test backend URLs.
         *
         * @param {Object} cfg Additional configuration for the pool.
         * @return {BasiGX.view.panel.GraphicPool} The created pool.
         */
        function createPool(cfg) {
            pool = Ext.create('BasiGX.view.panel.GraphicPool', Ext.apply({
                backendUrls: backendUrls
            }, cfg));
            return pool;
        }

        /**
         * Adds two pictures to the store of the pool and selects the second.
         *
         * @return {Ext.data.Model} The selected picture record.
         */
        function selectPicture() {
            var store = pool.pictureView.getStore();
            store.loadData([
                {id: 1, fileName: 'humpty.jpg'},
                {id: 2, fileName: 'dumpty.jpg'}
            ]);
            var rec = store.getById(2);
            pool.pictureView.getSelectionModel().select(rec);
            return rec;
        }

        beforeEach(function() {
            backendUrls = {
                pictureList: {url: 'resources/pictures/list.json'},
                pictureSrc: {url: 'resources/pictures/'},
                pictureUpload: {url: 'upload'},
                graphicDelete: {url: 'graphic/delete/', method: 'DELETE'}
            };
            stubs = {
                url: sinon.stub(BasiGX.util.Url, 'getWebProjectBaseUrl')
                    .returns('/'),
                load: sinon.stub(Ext.data.Store.prototype, 'load'),
                csrfValue: sinon.stub(BasiGX.util.CSRF, 'getValue')
                    .returns('csrf-token'),
                csrfHeader: sinon.stub(BasiGX.util.CSRF, 'getHeader')
                    .returns({'X-CSRF-TOKEN': 'csrf-token'}),
                info: sinon.stub(BasiGX, 'info'),
                error: sinon.stub(BasiGX, 'error'),
                confirm: sinon.stub(BasiGX, 'confirm'),
                warn: sinon.stub(Ext.log, 'warn'),
                request: sinon.stub(Ext.Ajax, 'request')
            };
        });

        afterEach(function() {
            if (pool && !pool.destroyed) {
                pool.destroy();
            }
            pool = null;
            Ext.Object.each(stubs, function(key, stub) {
                stub.restore();
            });
        });

        describe('initialization', function() {
            it('loads the picture list from the backend', function() {
                createPool();
                var store = pool.pictureView.getStore();
                expect(store.getProxy().getUrl()).to.be(
                    '/resources/pictures/list.json');
                expect(stubs.load.called).to.be(true);
            });

            it('adds a hidden csrf field if configured', function() {
                createPool({useCsrfToken: true});
                var field = pool.down('hiddenfield[name=_csrf]');
                expect(field.getValue()).to.be('csrf-token');
            });

            it('adds no csrf field by default', function() {
                createPool();
                expect(pool.down('hiddenfield[name=_csrf]')).to.be(null);
            });

            it('can hide the close button', function() {
                createPool({useCloseButton: false});
                var btns = pool.down('toolbar[dock=bottom]').query('button');
                expect(btns[2].hidden).to.be(true);
            });
        });

        describe('#onUploadButtonClick', function() {
            var form;
            var submitStub;

            beforeEach(function() {
                createPool();
                form = pool.down('form').getForm();
                submitStub = sinon.stub(form, 'submit');
            });

            afterEach(function() {
                submitStub.restore();
            });

            it('does not submit an invalid form', function() {
                pool.onUploadButtonClick();
                expect(submitStub.called).to.be(false);
            });

            it('submits a valid form to the upload url', function() {
                var validStub = sinon.stub(form, 'isValid').returns(true);
                pool.onUploadButtonClick();
                expect(submitStub.calledOnce).to.be(true);
                expect(submitStub.firstCall.args[0].url).to.be('/upload');
                validStub.restore();
            });

            it('reloads the pictures after a successful upload', function() {
                var validStub = sinon.stub(form, 'isValid').returns(true);
                pool.onUploadButtonClick();
                var opts = submitStub.firstCall.args[0];
                stubs.load.resetHistory();
                opts.success(form, {result: {success: true}});
                expect(stubs.load.calledOnce).to.be(true);
                expect(stubs.error.called).to.be(false);
                validStub.restore();
            });

            it('shows an error if the upload was not successful', function() {
                var validStub = sinon.stub(form, 'isValid').returns(true);
                pool.onUploadButtonClick();
                var opts = submitStub.firstCall.args[0];
                opts.success(form, {result: {success: false}});
                expect(stubs.error.calledOnce).to.be(true);
                opts.failure();
                expect(stubs.error.calledTwice).to.be(true);
                expect(stubs.error.firstCall.args[0]).to.contain('upload');
                validStub.restore();
            });
        });

        describe('#sendDeletionRequest', function() {
            var rec;

            beforeEach(function() {
                createPool({useCsrfToken: true});
                rec = selectPicture();
                pool.sendDeletionRequest(rec);
                stubs.load.resetHistory();
            });

            it('sends the request to the delete url', function() {
                var opts = stubs.request.firstCall.args[0];
                expect(opts.url).to.be('/graphic/delete/2');
                expect(opts.method).to.be('DELETE');
                expect(opts.headers).to.eql({'X-CSRF-TOKEN': 'csrf-token'});
            });

            it('uses POST if no method is configured', function() {
                delete pool.getBackendUrls().graphicDelete.method;
                pool.sendDeletionRequest(rec);
                expect(stubs.request.secondCall.args[0].method).to.be('POST');
            });

            it('reloads on a successful JSON response', function() {
                var opts = stubs.request.firstCall.args[0];
                opts.success({responseText: '{"success": true}'});
                expect(stubs.load.calledOnce).to.be(true);
                expect(stubs.info.firstCall.args[0]).to.be(
                    'Image successfully deleted');
            });

            it('does nothing on an unsuccessful JSON response', function() {
                var opts = stubs.request.firstCall.args[0];
                opts.success({responseText: '{"success": false}'});
                expect(stubs.load.called).to.be(false);
                expect(stubs.info.called).to.be(false);
            });

            it('reloads on an empty 204 response', function() {
                var opts = stubs.request.firstCall.args[0];
                opts.success({responseText: '', status: 204});
                expect(stubs.load.calledOnce).to.be(true);
                expect(stubs.info.calledOnce).to.be(true);
            });

            it('shows an error on other empty responses', function() {
                var opts = stubs.request.firstCall.args[0];
                opts.success({responseText: '', status: 200});
                expect(stubs.load.called).to.be(false);
                expect(stubs.error.firstCall.args[0]).to.be(
                    'Image deletion failed');
            });

            it('shows an error on failure', function() {
                stubs.request.firstCall.args[0].failure();
                expect(stubs.error.calledOnce).to.be(true);
            });
        });

        describe('#onOkButtonClick', function() {
            it('informs the user if nothing is selected', function() {
                createPool();
                pool.onOkButtonClick();
                expect(stubs.info.firstCall.args[0]).to.be('No image selected');
            });

            it('calls the callback with the selection and closes the window',
                function() {
                    var cb = sinon.spy();
                    createPool({okClickCallbackFn: cb});
                    var win = Ext.create('Ext.window.Window', {items: [pool]});
                    win.show();
                    var rec = selectPicture();
                    expect(pool.getSelectedPicture()).to.be(rec);
                    pool.onOkButtonClick();
                    expect(cb.calledOnce).to.be(true);
                    expect(cb.firstCall.args[0]).to.be(rec);
                    expect(win.destroyed).to.be(true);
                });

            it('warns without a callback', function() {
                createPool();
                selectPicture();
                pool.onOkButtonClick();
                expect(stubs.warn.calledOnce).to.be(true);
            });
        });

        describe('#onDelButtonClick', function() {
            var sendStub;

            beforeEach(function() {
                createPool();
                sendStub = sinon.stub(pool, 'sendDeletionRequest');
            });

            afterEach(function() {
                sendStub.restore();
            });

            it('informs the user if nothing is selected', function() {
                pool.onDelButtonClick();
                expect(stubs.confirm.called).to.be(false);
                expect(stubs.info.firstCall.args[0]).to.be('No image selected');
            });

            it('deletes the picture after confirmation', function() {
                var cb = sinon.spy();
                pool.setDeleteClickCallbackFn(cb);
                var rec = selectPicture();
                pool.onDelButtonClick();
                var confirmOpts = stubs.confirm.firstCall.args[1];
                expect(stubs.confirm.firstCall.args[0]).to.contain('delete');
                confirmOpts.fn('yes');
                expect(sendStub.calledWith(rec)).to.be(true);
                expect(cb.calledWith(rec)).to.be(true);
            });

            it('warns without a delete callback', function() {
                selectPicture();
                pool.onDelButtonClick();
                stubs.confirm.firstCall.args[1].fn('yes');
                expect(sendStub.calledOnce).to.be(true);
                expect(stubs.warn.calledOnce).to.be(true);
            });

            it('cancels the deletion', function() {
                selectPicture();
                pool.onDelButtonClick();
                stubs.confirm.firstCall.args[1].fn('no');
                expect(sendStub.called).to.be(false);
                expect(stubs.info.firstCall.args[0]).to.be(
                    'Deletion cancelled.');
            });
        });

        describe('#onCloseButtonClick', function() {
            it('closes the parent window', function() {
                createPool();
                var win = Ext.create('Ext.window.Window', {items: [pool]});
                win.show();
                pool.onCloseButtonClick();
                expect(win.destroyed).to.be(true);
            });

            it('does nothing without a window', function() {
                createPool();
                pool.onCloseButtonClick();
                expect(pool.destroyed).to.not.be(true);
            });
        });
    });
});
