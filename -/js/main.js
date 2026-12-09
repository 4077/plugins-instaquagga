// head {
var __nodeId__ = "plugins_quagga__main";
var __nodeNs__ = "plugins_quagga";
// }

(function (__nodeNs__, __nodeId__) {
    $.widget(__nodeNs__ + "." + __nodeId__, $.ewma.node, {
        options: {
            collectedCodes: []
        },

        __create: function () {
            var w = this;
            var o = w.options;
            var $w = w.element;

            w.bind();
        },

        instascan: {

            stream: null,

            scanner: null,
        },

        bind: function () {
            var w = this;
            var o = w.options;
            var $w = w.element;

            $(window).on("beforeunload", function () {
                w.stopQuagga();
                w.stopInstascan();
            });

            $(".close_button", $w).click(function () {
                w.stopQuagga();
                w.stopInstascan();

                w.r('close');
            });

            w.init();
        },

        init: function () {
            var w = this;
            var o = w.options;
            var $w = w.element;

            w.initCameras();

            Quagga.onProcessed(function (result) {
                var drawingCtx = Quagga.canvas.ctx.overlay;
                var drawingCanvas = Quagga.canvas.dom.overlay;

                if (result) {
                    if (result.boxes) {
                        drawingCtx.clearRect(0, 0, parseInt(drawingCanvas.getAttribute("width")), parseInt(drawingCanvas.getAttribute("height")));

                        result.boxes.filter(function (box) {
                            return box !== result.box;
                        }).forEach(function (box) {
                            Quagga.ImageDebug.drawPath(box, {x: 0, y: 1}, drawingCtx, {color: "green", lineWidth: 2});
                        });
                    }

                    if (result.box) {
                        Quagga.ImageDebug.drawPath(result.box, {x: 0, y: 1}, drawingCtx, {color: "#00F", lineWidth: 2});
                    }

                    if (result.codeResult && result.codeResult.code) {
                        Quagga.ImageDebug.drawPath(result.line, {x: 'x', y: 'y'}, drawingCtx, {color: 'red', lineWidth: 3});
                    }
                }
            });

            Quagga.onDetected(function (result) {
                var code = result.codeResult.code;

                if (!isset(o.collectedCodes[code])) {
                    o.collectedCodes[code] = true;

                    w.mr('handleBarcode', {
                        code: code,
                    });

                    ewma.console('bar ' + value);

                    p('detected: ' + code);
                } else {
                    p('detected: ' + code + ' (again)');
                }
            });

            // instascan

            w.instascan.scanner = new Instascan.Scanner({
                video:  document.getElementById("input_stream"),
                mirror: false
            });

            w.instascan.scanner.addListener('scan', function (value) {
                // $w.addClass("scanned");

                w.mr('handleQrCode', {
                    value: value,
                });
            });
        },

        initCameras: function () {
            var w = this;
            var o = w.options;
            var $w = w.element;

            var $camera = $(".camera", $w);
            var cameras = [];
            var instascanCameras = [];

            Instascan.Camera.getCameras().then(function (_cameras) {
                instascanCameras = _cameras;

                p('Instascan>>');

                p(instascanCameras);

                w.instascan.scanner.start(instascanCameras[o.selectedCameraIndex]);
            }).catch(function (e) {
                console.error(e);
            });

            return Quagga.CameraAccess.enumerateVideoDevices().then(function (devices) {
                cameras = devices;

                p('Quagga>>');
                p(cameras);

                var camerasIds = cameras.map(function (camera) {
                    return camera.deviceId;
                });

                var rearCameraIds = cameras.filter(function (camera) {
                    return (camera.kind === 'videoinput' && camera.label.toLowerCase().indexOf('back') !== -1);
                }).map(function (camera) {
                    return camera.deviceId;
                });

                if (o.selectedCameraIndex === null) {
                    if (rearCameraIds.length > 0) {
                        o.selectedCameraIndex = camerasIds.indexOf(rearCameraIds[0]);
                    } else {
                        o.selectedCameraIndex = 0;
                    }

                    w.r('setCamera', {
                        index:      o.selectedCameraIndex,
                        browser_id: ewma.getBrowserId()
                    });
                }

                if (cameras.length > 0) {
                    $camera.find(".camera_icon").show();

                    var renderCamerasButtons = function () {
                        $(".camera_button", $w).removeClass("current");
                        $(".camera_button[index='" + o.selectedCameraIndex + "']", $w).addClass("current");
                    };

                    for (var i in cameras) {
                        i = parseInt(i);

                        var $cameraButton = $("<div></div>");

                        $cameraButton.addClass("camera_button").html(i + 1).attr("index", i).appendTo($camera);

                        if (i === o.selectedCameraIndex) {
                            $cameraButton.addClass("current");
                        }

                        $cameraButton.click(function () {
                            o.selectedCameraIndex = parseInt($(this).attr("index"));
                            o.deviceId = cameras[o.selectedCameraIndex].deviceId;

                            w.stopQuagga();
                            w.stopInstascan();

                            renderCamerasButtons();

                            w.initQuagga();
                            w.instascan.scanner.stop();
                            w.instascan.scanner.start(instascanCameras[o.selectedCameraIndex]);

                            w.r('setCamera', {
                                index:      o.selectedCameraIndex,
                                browser_id: ewma.getBrowserId()
                            });
                        });
                    }

                    o.deviceId = cameras[o.selectedCameraIndex].deviceId;
                    o.selectedCameraIndex = constrains(o.selectedCameraIndex, 0, cameras.length - 1);

                    renderCamerasButtons();

                    w.initQuagga();
                }
            });
        },

        initQuagga: function () {
            var w = this;
            var o = w.options;
            var $w = w.element;

            var config = o.baseConfig;

            config.inputStream.constraints.deviceId = o.deviceId;
            config.inputStream.target = $(".reader", $w).get(0);
            config.numOfWorkers = navigator.hardwareConcurrency ? navigator.hardwareConcurrency : 1;

            Quagga.init(config, function (error) {
                if (error) {
                    console.log(error);

                    return;
                }

                w.startQuagga();

                w.addAreaOverlay(config);
            });
        },

        quaggaStarted: false,

        startQuagga: function () {
            var w = this;
            var o = w.options;
            var $w = w.element;

            Quagga.start();

            w.quaggaStarted = true;
        },

        stopQuagga: function () {
            var w = this;
            var o = w.options;
            var $w = w.element;

            if (w.quaggaStarted) {
                Quagga.stop();
            }
        },

        stopInstascan: function () {
            var w = this;

            if (null !== w.instascan.scanner) {
                w.instascan.scanner.stop();
            }
        },

        addAreaOverlay: function (config) {
            var w = this;
            var o = w.options;
            var $w = w.element;

            if (config.inputStream.area) {
                var $reader = $(".reader", $w);

                var commonCss = {
                    position:        "absolute",
                    backgroundColor: "rgba(0, 0, 0, 0.9)"
                };

                var $l = $("<div></div>").css(commonCss).appendTo($reader);
                var $t = $("<div></div>").css(commonCss).appendTo($reader);
                var $r = $("<div></div>").css(commonCss).appendTo($reader);
                var $b = $("<div></div>").css(commonCss).appendTo($reader);

                var area = config.inputStream.area;

                $l.css({
                    left:   0,
                    top:    0,
                    width:  area.left + "%",
                    height: "100%"
                });

                $t.css({
                    left:   area.left + "%",
                    top:    0,
                    width:  (100 - area.left - area.right) + "%",
                    height: area.top + "%"
                });

                $r.css({
                    left:   (100 - area.right) + "%",
                    top:    0,
                    width:  area.right + "%",
                    height: "100%"
                });

                $b.css({
                    left:   area.left + "%",
                    top:    (100 - area.bottom) + "%",
                    width:  (100 - area.left - area.right) + "%",
                    height: area.bottom + "%",
                });
            }
        },

        reset: function () {
            var w = this;
            var o = w.options;
            var $w = w.element;

            o.collectedCodes = [];
        }
    });
})
(__nodeNs__, __nodeId__);
