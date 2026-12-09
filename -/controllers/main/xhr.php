<?php namespace plugins\instaquagga\controllers\main;

class Xhr extends \Controller
{
    public $allow = self::XHR;

    public function close()
    {
        $this->c('~:close|');

        if ($call = $this->d('~:calls/xhrClose|')) {
            $this->_call($call)->perform();
        }
    }

    public function setCamera()
    {
        if ($browserId = $this->data('browser_id')) {
            $this->s('~:selected_camera_index/' . $browserId . '|', $this->data('index'), RR);
        }
    }

    public function handleBarcode()
    {
        if ($code = $this->data('code')) {
            if ($call = $this->d('~:calls/handle_barcode|')) {
                $this->_call($call)->ra(['code' => $code])->perform();
            }
        }
    }

    public function handleQrCode()
    {
        if ($value = $this->data('value')) {
            if ($call = $this->d('~:calls/handle_qr_code|')) {
                $this->_call($call)->ra(['value' => $value])->perform();
            }
        }
    }
}
