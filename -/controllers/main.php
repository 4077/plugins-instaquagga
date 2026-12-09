<?php namespace plugins\instaquagga\controllers;

class Main extends \Controller
{
    private $s;

    public function __create()
    {
        $this->dmap('|', 'calls');

        $this->s = $this->s('|', [
            'selected_camera_index' => [] // browser_id => index
        ]);
    }

    public function open()
    {
        $this->app->html->addContainer($this->_nodeId(), $this->view());

        $selectedCameraIndex = null;
        if ($browserId = $this->data('browser_id')) {
            $selectedCameraIndex = $this->s['selected_camera_index'][$browserId] ?? null;
        }

        $this->widget(':|', [
            'selectedCameraIndex' => $selectedCameraIndex,
            'baseConfig'          => dataSets()->get('modules/plugins-quagga:base_config:'),
            '.r'                  => [
                'close'         => $this->_p('>xhr:close|'),
                'setCamera'     => $this->_p('>xhr:setCamera|'),
                'handleBarcode' => $this->_p('>xhr:handleBarcode|'),
                'handleQrCode'  => $this->_p('>xhr:handleQrCode|'),
            ]
        ]);
    }

    public function close()
    {
        $this->app->html->removeContainer($this->_nodeId());
    }

    public function reload()
    {
        $this->jquery('|')->replace($this->view());
    }

    private function view()
    {
        $v = $this->v('|');

        $this->css();

        $this->js('instascan.min');
        $this->js('quagga');

        return $v;
    }
}
