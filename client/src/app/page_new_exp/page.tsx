'use client';

import styles from "../page.module.css";
import AceEditor from "react-ace";
import { useState, useEffect } from 'react';
import { AVRRunner } from '../services/execute';
import classNames from 'classnames';
import "@wokwi/elements";
import Link from 'next/link'

import "ace-builds/src-noconflict/mode-c_cpp";
import "ace-builds/src-noconflict/theme-monokai";
import "ace-builds/src-noconflict/ext-language_tools";

export default function () {
  const codeTrafLights = `
  // 11 - Red, 10 - Yellow, 9 - Green
  int leds[] = {11, 10, 9};
  
  void setup()
  {
    for( int i = 0; i < sizeof( leds ) / sizeof( leds[0] ); i++ )
    {
        pinMode( leds[i], OUTPUT );
    }
  }

  void loop()
  {
    // 1. Початок: горить ЧЕРВОНИЙ світлофор (10 секунд)
    digitalWrite(leds[0], HIGH);
    digitalWrite(leds[1], LOW);
    digitalWrite(leds[2], LOW);
    delay(10000); 
    // 2. Вмикаємо ЖОВТИЙ (підготовка до руху, 1.5 секунди)
    digitalWrite(leds[1], HIGH);  
    delay(1500);

    // 3. Вимикаємо ЖОВТИЙ та ЧЕРВОНИЙ, вмикаємо ЗЕЛЕНИЙ на 5 секунд
    digitalWrite(leds[0], LOW); 
    digitalWrite(leds[1], LOW);
    digitalWrite(leds[2], HIGH);
    delay(5000); 

    // 4. Блимання ЗЕЛЕНОГО світла (4 рази по пів секунди)
    for(int i = 0; i < 4; i++) {
      digitalWrite(leds[2], LOW);
      delay(500);
      digitalWrite(leds[2], HIGH);
      delay(500);
    }

    // 5. Вмикається ЖОВТЕ світло на 2 секунди перед червоним, гасне зелений
    digitalWrite(leds[2], LOW); 
    digitalWrite(leds[1], HIGH); 
    delay(2000); 
    
    // 6. Вимикаємо жовтий, після цього цикл повторюється і вмикається ЧЕРВОНИЙ
    digitalWrite(leds[1], LOW);
  }
  `;

  const calculatedClassName = (color: string) => {
    return classNames('', {
      [styles.red]: color === 'red',
      [styles.yellow]: color === 'yellow',
      [styles.green]: color === 'green'
    });
  }

  const [leds, setLeds] = useState([
    { id: 0, pin: 11, value: false, color: 'red' }, 
    { id: 1, pin: 10, value: false, color: 'yellow' }, 
    { id: 2, pin: 9,  value: false, color: 'green' },  
  ]);

  const [code, setCode] = useState(codeTrafLights);
  const [runner, setRunner] = useState<AVRRunner>(() => new AVRRunner()); 
  const [status, setStatus] = useState('');
  const [buildResult, setBuildResult] = useState('');
  const [hex, setHex] = useState(null);

  runner.portB.addListener((value) => {
    updateLEDs(value, 8);
  });

  const handleBuildAndUpload = async () => {
    setHex(null);
    try {
      const response = await fetch('http://localhost:8080/api/build', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          code: code
        }),
      });
      if (response.ok) {
        const result = await response.json();
        setBuildResult(result.output);
        setHex(result.hex);
        setStatus(result.code == 0 ? 'Success' : 'Error');
      } else {
        console.error('Failed to build and upload:', response.statusText);
        setBuildResult('Failed to build and upload');
        setStatus('Error');
      }
    } catch (error) {
      console.error('Error during API call:', error);
      setBuildResult('Error during API call');
    }
  };
  
  const updateLEDs = (value: number, startPin: number) => {
    for (const led of leds) {
      const pin = led.pin;
      if (pin >= startPin && pin <= startPin + 8) {
        setLeds((prevLeds) =>
          prevLeds.map((led) =>
            led.pin === pin ? { ...led, value: value & (1 << (pin - startPin)) ? true : false } : led
          )
        );
      }
    }
  };

  const onChange = (newValue: string) => {
    setCode(newValue);
  };

  useEffect(() => {
    setLeds(leds.map((led) => ({ ...led, value: false })));
    runner.stop();
    if (hex) {
      runner.uploadHex(hex || '');
      runner.execute(() =>{})
    } 
  }, [hex]);

  return (
    <main className={styles.main}>
      <div className={styles.container}>
        <div>
            <Link href="/">Home</Link>
        </div>
        <div className={styles.column}>
          <AceEditor
            value={code}
            mode="c_cpp"
            theme="monokai"
            name="UNIQUE_ID_OF_DIV"
            onChange={onChange}
            editorProps={{ $blockScrolling: true }}
          />
          <button onClick={handleBuildAndUpload}>Build and Upload</button>
        </div>
        <div className={styles.column}>
          {leds.map((led) => (
            <wokwi-led key={led.id} color={led.color} label={`LED-${led.id}`} value={led.value ? true : undefined} ></wokwi-led>
          ))}
        </div>
      </div>
     
      <div>
        <h2>OUTPUT</h2>
        <h3>Status: {status} </h3>
        <div id="output">
          {buildResult}
        </div>
      </div>
    </main >
  );
}