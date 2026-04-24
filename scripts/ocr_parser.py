#!/usr/bin/env python3
"""Image OCR parser for ticket import. Extracts device info from monitoring screenshots."""
import sys, json, re, subprocess, tempfile, os

def run_ocr(image_path):
    with tempfile.NamedTemporaryFile(suffix='.txt', delete=False) as f:
        tmp_out = f.name
    try:
        subprocess.run(
            ['tesseract', image_path, tmp_out.replace('.txt',''), '-l', 'chi_sim+eng', '--psm', '6'],
            capture_output=True, timeout=30
        )
        with open(tmp_out, 'r', encoding='utf-8') as f:
            return f.read()
    finally:
        if os.path.exists(tmp_out):
            os.unlink(tmp_out)

def clean_name(name):
    """Fix common OCR artifacts in device names."""
    # Fix prefix: 了X/IDX/IX/Dx -> DX
    name = re.sub(r'^[了IDid]+(?=[Xx])', 'D', name)
    name = re.sub(r'^Dx', 'DX', name)
    name = re.sub(r'^[了ID]+(?=[A-Z\u4e00-\u9fa5])', '', name)
    # Remove spaces
    name = re.sub(r'\s+', '', name)
    return name

def parse_ocr_text(text):
    lines = [l.strip() for l in text.strip().split('\n') if l.strip()]
    results = []
    
    for line in lines:
        # Skip header
        if any(kw in line for kw in ['监控点名称', '所在区域', '在线状态', '录制状态', '预览状态']):
            continue
        
        # Extract device number: 6-digit ID, or L/R + 6 digits
        num_match = re.search(r'(\d{6})', line)
        if not num_match:
            continue
        
        device_no = num_match.group(1)
        
        # Extract name: everything before the area/IP section
        # Look for the device name pattern: prefix + Chinese location + number
        name_match = re.search(r'([A-Za-z\u4e00-\u9fa5\-\.\s]+?' + device_no + r')', line)
        if name_match:
            name = name_match.group(1).strip()
        else:
            # Fallback: take text before IP pattern
            parts = re.split(r'\d{1,3}\.\d{1,3}\.\d{1,3}', line)
            name = parts[0].strip() if parts else ''
        
        name = clean_name(name)
        
        # Extract IP prefix
        ip_match = re.search(r'(\d{1,3}\.\d{1,3}\.\d{1,3})', line)
        ip_prefix = ip_match.group(1) if ip_match else ''
        
        # Extract duration - handle both "X天Y.Z小时" and "Y.Z小时"
        dur_match = re.search(r'(\d+)\s*(?:天|K)\s*(\d+\.?\d*)\s*小时', line)
        if dur_match:
            duration = f"{dur_match.group(1)}天{dur_match.group(2)}小时"
        else:
            dur_match2 = re.search(r'(\d+\.?\d*)\s*小时', line)
            duration = f"{dur_match2.group(1)}小时" if dur_match2 else ''
        
        # Check for fault
        is_fault = any(kw in line for kw in ['摄像头坏了', '坏了', '故障', '损坏', '故障'])
        remark = '摄像头坏了' if is_fault else ''
        
        if name and device_no:
            results.append({
                'name': name,
                'deviceNo': device_no,
                'ipPrefix': ip_prefix,
                'duration': duration,
                'remark': remark,
                'isFault': is_fault,
                'rawLine': line
            })
    
    return results

if __name__ == '__main__':
    if len(sys.argv) < 2:
        print(json.dumps({'error': 'Usage: ocr_parser.py <image_path>'}, ensure_ascii=False))
        sys.exit(1)
    
    image_path = sys.argv[1]
    if not os.path.exists(image_path):
        print(json.dumps({'error': f'File not found: {image_path}'}, ensure_ascii=False))
        sys.exit(1)
    
    text = run_ocr(image_path)
    results = parse_ocr_text(text)
    
    output = {
        'rawText': text,
        'devices': results,
        'totalDevices': len(results),
        'faultDevices': len([r for r in results if r['isFault']])
    }
    print(json.dumps(output, ensure_ascii=False, indent=2))
