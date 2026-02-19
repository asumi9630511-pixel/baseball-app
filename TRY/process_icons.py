import os
from PIL import Image, ImageOps

def process_icons():
    original_path = 'assets/icons/original.jpg'
    if not os.path.exists(original_path):
        print(f"Error: {original_path} not found")
        return

    img = Image.open(original_path).convert('RGB')
    orig_w, orig_h = img.size # 747, 1024

    # Extract background color from top-left
    bg_color = img.getpixel((10, 10))
    print(f"Sampled BG color: {bg_color}")

    # The user wants two plans: A (keep sparkle), B (remove sparkle)
    # The sparkle is at the bottom right. 
    # Let's locate it. It's roughly in the bottom 50px area.
    
    # We will create two versions of the "source" image first
    img_a = img.copy()
    img_b = img.copy()
    
    # Remove sparkle for Plan B
    # Sparkle is a white star. We can patch it with the sampled BG color.
    # Looking at the original: sparkle is roughly in x:[670, 730], y:[950, 1010]
    # We'll use a slightly larger patch to be safe, but since it's a gradient,
    # better to sample from very close to the sparkle.
    patch_color = img.getpixel((orig_w - 100, orig_h - 100)) # nearby bg
    # Patch area: bottom right corner region
    # Coordinate check from visual: it's not quite in the corner, but near it.
    img_b.paste(patch_color, [orig_w - 90, orig_h - 90, orig_w - 10, orig_h - 10])

    def create_sized_icons(source_img, name_prefix):
        # Target: 1024x1024
        # We need to center the 747x1024 image in a 1024x1024 square.
        # However, the user wants "safe margins" and "logo expanded 5-10% if needed".
        
        # 1. Create 1024x1024 canvas
        canvas = Image.new('RGB', (1024, 1024), bg_color)
        
        # 2. Determine Logo area to crop/center
        # The logo is centered in the original 747x1024.
        # We'll crop a square area around the center.
        # If we take a 1024 square from a 747 image, we need to pad.
        # Since the original height is 1024 and width is 747, 
        # pasting the whole 747x1024 into the center of a 1024x1024 canvas gives:
        offset_x = (1024 - orig_w) // 2
        canvas.paste(source_img, (offset_x, 0))
        
        # 3. User request: "ロゴ全体を5〜10%だけ拡大して中央に寄せ"
        # Let's crop the logo part specifically to make it pop more.
        # Approximate logo box in 747x1024: 
        # y from ~300 to ~700. x from ~100 to ~650.
        # Let's just scale the whole thing up slightly if it feels too slim.
        # Scaling 1.1x
        scale = 1.12
        new_w = int(orig_w * scale)
        new_h = int(orig_h * scale)
        scaled_img = source_img.resize((new_w, new_h), Image.Resampling.LANCZOS)
        
        # Create a new canvas for the scaled version
        scaled_canvas = Image.new('RGB', (1024, 1024), bg_color)
        paste_x = (1024 - new_w) // 2
        paste_y = (1024 - new_h) // 2
        scaled_canvas.paste(scaled_img, (paste_x, paste_y))
        
        # Final sharpening/contrast (mild)
        from PIL import ImageEnhance
        enhancer = ImageEnhance.Sharpness(scaled_canvas)
        final_img = enhancer.enhance(1.2) # mild sharpening
        
        # Export sizes
        for size in [1024, 512, 192]:
            out_img = final_img.resize((size, size), Image.Resampling.LANCZOS)
            filename = f"assets/icons/{name_prefix}_{size}.png"
            out_img.save(filename, "PNG")
            print(f"Saved {filename}")

    # Generate Plan A and Plan B
    create_sized_icons(img_a, "icon_plan_a")
    create_sized_icons(img_b, "icon_plan_b")

if __name__ == "__main__":
    process_icons()
