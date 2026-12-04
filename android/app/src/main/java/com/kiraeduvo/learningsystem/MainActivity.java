package com.kiraeduvo.learningsystem;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // 自己写的插件（不在 node_modules 里）要在 super.onCreate 之前登记
        registerPlugin(KidSpeechPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
