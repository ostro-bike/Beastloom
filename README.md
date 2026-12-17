# Beastloom

**Rig a creature, animate a move and export a skinned GLB in one offline HTML file.** Bring a static mesh from a 3D generator, a sculpting app or your own modeling pipeline. Start with the included Emberwing dragon to see the editor in motion.

[**Download Beastloom.html**](https://github.com/ostro-bike/Beastloom/raw/refs/heads/main/Beastloom.html) · [日本語ガイド](#日本語ガイド) · [MIT](LICENSE)

![The built-in dragon with editable joint markers](preview.jpg)

Open the downloaded file in a desktop browser with WebGL 2. No account or server needed. Files stay on your machine. If the download opens as text, save the linked file with the .html extension.

### Try a first move

1. Choose **Motion → Flight**. Adjust the amplitude and duration.
2. Pick **Head**. Pause and add a key at frame 0. Move to frame 60, change Z to 20°, then return Z to 0° at frame 120. Press play.
3. Choose **Surface → Scales** to try a new skin. Adjust density, relief and color. Download separate PNG maps or leave the original material selected.
4. **Save** keeps the original file, rig and keyframes in a .beast project. **Export GLB** bakes the current clip for another 3D app or game engine.

### Bring your own creature

Drop a self-contained GLB or geometry-only OBJ into the viewport. Use **Side** and rotate the model until its head points right. Apply a quadruped, winged, serpent or root-only template. Rotation and template replacement reset the skeleton and keys. Save first.

Select a joint, choose **Add child**, then click the mesh. Use XYZ sliders to move the joint inside the volume. Automatic distance weights blend up to four joints per vertex. Higher falloff gives a sharper boundary. Choose **Custom** to animate your own poses from scratch.

### Alpha limits

- Designed for static, Y-up meshes. Import normalizes size and rebuilds the skeleton. Existing rigs, animations and morphs are discarded. Only the first material per mesh is used. Use uncompressed GLB with embedded images.
- Templates fit bounds. Adjust joint positions by hand, especially near wings, horns and closely spaced legs. There is no IK, contact solver or weight painting yet.
- Procedural color and normal maps are generated at 512, 1024 or 2048 pixels. A single surface replaces all materials. UV-less models use planar projection and may show stretching.
- Each export contains one clip. Projects embed their input model, so check redistribution rights before sharing them.

### 日本語ガイド

[単体HTMLをダウンロード](https://github.com/ostro-bike/Beastloom/raw/refs/heads/main/Beastloom.html)してPCのブラウザで開きます。画面上部の言語ボタンで日本語と英語を切り替えられます。

1. 素材を用意せず試す場合は「モーション」で羽ばたきや突進を選んでください。
2. 自作モデルは未圧縮のGLBまたはOBJをドロップします。「側面」で頭を右に向けて、四足・翼付き・蛇型などの骨格を適用します。向きの補正と骨格の置き換えでキーが初期化されるので、先に保存してください。
3. 親を選んで「子ボーン」を押し、モデルをクリックします。XYZで骨を体内へ移動するとウェイトを再計算します。自動配置は外形に基づくため、脚や翼の位置を確認してください。
4. 「手付け」でタイムラインの位置を選び、関節を回転させるとキーを記録できます。既存の動作に回転を重ねることもできます。
5. 「質感」は全身共通の色と法線マップを手続き的に作ります。UVのないモデルは正面投影になり、側面が伸びることがあります。
6. 作業の再開には元モデルを含む .beast を保存します。GLBには選択中の動作を1本書き出します。読み込み時にサイズを正規化し、既存の骨やアニメーションは保持しません。

### Development

Use Node.js 20+ and run `npm ci`, `node --test`, then `npm run build`. The result is `dist/Beastloom.html`. Copy it to the repository root when updating the portable edition. `npm start` serves a local preview on port 4178.

Bug reports with a minimal, redistributable example are welcome. For rigging issues please include a side view, the selected template and the expected motion. If the tool helped you, a star makes it easier for other creature artists to find.

Built with [Three.js](https://threejs.org/). The portable file includes the license notices.

