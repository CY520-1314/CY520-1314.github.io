package com.liquidglass.java.miba;

import android.app.Activity;
import android.content.res.Configuration;
import android.content.res.TypedArray;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.util.Log;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStreamWriter;
import java.io.PrintWriter;
import java.util.Random;

/**
 * Java 7 version of the supplied Lua demo page.
 *
 * Drawable filenames used by this Activity:
 *   res/drawable/arrow_left.png
 *   res/drawable/playlist_edit.png
 *   res/drawable/gauge.png
 *   res/drawable/bank_plus.png
 *
 * Android drawable resource names cannot contain '-'. Use '_' instead.
 */
public class MainActivity extends Activity {

    private static final class Palette {
        final int lightBg;
        final int darkBg;
        final int lightText;
        final int darkText;
        final int lightSubText;
        final int darkSubText;
        final int accent;

        Palette(int lightBg, int darkBg,
                int lightText, int darkText,
                int lightSubText, int darkSubText,
                int accent) {
            this.lightBg = lightBg;
            this.darkBg = darkBg;
            this.lightText = lightText;
            this.darkText = darkText;
            this.lightSubText = lightSubText;
            this.darkSubText = darkSubText;
            this.accent = accent;
        }
    }

    private final Random random = new Random();

    private final Palette[] md3Palettes = new Palette[] {
        new Palette(0xFFEADDFF, 0xFF381E72, 0xFF21005D, 0xFFEADDFF, 0xFF49454F, 0xFFD0BCFF, 0xFFD0BCFF),
        new Palette(0xFFD2E4FF, 0xFF00325A, 0xFF001D36, 0xFFD2E4FF, 0xFF49454F, 0xFFA0CAFD, 0xFFA0CAFD),
        new Palette(0xFFC6ECBA, 0xFF0F380A, 0xFF0A2008, 0xFFC6ECBA, 0xFF49454F, 0xFFAAE09A, 0xFFAAE09A),
        new Palette(0xFFFFD8E4, 0xFF491022, 0xFF31111D, 0xFFFFD8E4, 0xFF49454F, 0xFFEFB8C8, 0xFFEFB8C8),
        new Palette(0xFFFFDCC2, 0xFF4A2800, 0xFF301400, 0xFFFFDCC2, 0xFF49454F, 0xFFFFB878, 0xFFFFB878),
        new Palette(0xFFB2EBF2, 0xFF00373A, 0xFF001F24, 0xFFB2EBF2, 0xFF49454F, 0xFF80DEEA, 0xFF80DEEA),
        new Palette(0xFFE7E0EC, 0xFF2B292B, 0xFF1C1B1F, 0xFFE6E1E5, 0xFF49454F, 0xFFCAC4D0, 0xFFD0BCFF),
        new Palette(0xFFFBE0D8, 0xFF36211C, 0xFF2C150F, 0xFFFBE0D8, 0xFF49454F, 0xFFE7BDB2, 0xFFE7BDB2)
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        installCrashHandler();

        setTitle("MibaGlass页面测试");
        try {
            // IMPORTANT: buildUi() calls setContentView(), which creates the
            // DecorView. configureWindow() must run AFTER that, otherwise
            // getWindow().getInsetsController() NPEs on a null DecorView.
            buildUi();
            configureWindow();
        } catch (Throwable t) {
            // Never let a UI-build failure kill the activity silently. Show the
            // error so it can be reported and fixed.
            Log.e("LiquidGlass", "UI build failed", t);
            writeCrashLog(t);
            showCrashScreen(t);
        }
    }

    /** Full-screen scrollable stack trace so the exact NPE can be diagnosed. */
    private void showCrashScreen(Throwable t) {
        try {
            ScrollView sv = new ScrollView(this);
            sv.setBackgroundColor(0xFF1C1B1F);
            TextView tv = new TextView(this);
            tv.setTextColor(0xFFFFF3E0);
            tv.setTextSize(12f);
            tv.setTypeface(Typeface.MONOSPACE);
            tv.setPadding(dp(16), dp(24), dp(16), dp(24));
            StringBuilder sb = new StringBuilder();
            sb.append("初始化失败: ").append(t.getClass().getSimpleName())
              .append(": ").append(t.getMessage()).append("\n\n");
            java.io.StringWriter sw = new java.io.StringWriter();
            t.printStackTrace(new PrintWriter(sw));
            sb.append(sw.toString());
            tv.setText(sb.toString());
            sv.addView(tv);
            setContentView(sv);
        } catch (Throwable ignored) {
            try {
                Toast.makeText(this, "初始化失败: " + t.getClass().getSimpleName() + ": " + t.getMessage(),
                        Toast.LENGTH_LONG).show();
            } catch (Throwable ignored2) {
            }
        }
    }

    private void buildUi() {
        final FrameLayout root = new FrameLayout(this);
        root.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));

        final FrameLayout sampleParent = new FrameLayout(this);
        root.addView(sampleParent, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));

        // Scrollable MD3 card list.
        ScrollView scrollView = new ScrollView(this);
        scrollView.setVerticalScrollBarEnabled(false);
        sampleParent.addView(scrollView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));

        final LinearLayout listContainer = new LinearLayout(this);
        listContainer.setOrientation(LinearLayout.VERTICAL);
        listContainer.setPadding(0, dp(120), 0, dp(120));
        scrollView.addView(listContainer, new ScrollView.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT));

        // Left glass icon button.
        final LiquidButton backButton = new LiquidButton(this);
        FrameLayout.LayoutParams backLp = new FrameLayout.LayoutParams(dp(45), dp(45));
        backLp.gravity = Gravity.LEFT | Gravity.TOP;
        backLp.leftMargin = dp(15);
        backLp.topMargin = dp(55);
        sampleParent.addView(backButton, backLp);

        // Right glass text button.
        LiquidButton settingButton = new LiquidButton(this);
        settingButton.setText("Setting");
        FrameLayout.LayoutParams settingLp = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, dp(45));
        settingLp.gravity = Gravity.RIGHT | Gravity.TOP;
        settingLp.rightMargin = dp(15);
        settingLp.topMargin = dp(55);
        sampleParent.addView(settingButton, settingLp);

        // Wide bottom glass button.
        LiquidButton wideButton = new LiquidButton(this);
        FrameLayout.LayoutParams wideLp = new FrameLayout.LayoutParams(
                percentWidth(0.80f), dp(50));
        wideLp.gravity = Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL;
        wideLp.bottomMargin = dp(100);
        sampleParent.addView(wideButton, wideLp);

        // Bottom tabs.
        final LiquidBottomTabs navigation = new LiquidBottomTabs(this);
        FrameLayout.LayoutParams navLp = new FrameLayout.LayoutParams(
                percentWidth(0.80f), dp(64));
        navLp.gravity = Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL;
        navLp.bottomMargin = dp(30);
        sampleParent.addView(navigation, navLp);

        setContentView(root);

        // Reserve space for the status bar (top) and gesture navigation bar (bottom)
        // so the glass content is never obscured by them.
        root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override
            public WindowInsets onApplyWindowInsets(View v, WindowInsets insets) {
                int top = 0;
                int bottom = 0;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    android.graphics.Insets bars =
                            insets.getInsets(WindowInsets.Type.systemBars());
                    top = bars.top;
                    bottom = bars.bottom;
                } else {
                    top = insets.getSystemWindowInsetTop();
                    bottom = insets.getSystemWindowInsetBottom();
                }
                root.setPadding(0, top, 0, bottom);
                return insets;
            }
        });

        // Equivalent to the Lua task(10, ...).
        listContainer.postDelayed(new Runnable() {
            @Override
            public void run() {
                int i;
                for (i = 1; i <= 30; i++) {
                    listContainer.addView(createGlassItem(i));
                }
            }
        }, 10L);

        // Lua: 导航栏.setTabs({...})
        LiquidBottomTab homeTab = navigation.addTabResource(R.drawable.playlist_edit, "首页");
        homeTab.setIconSizeDp(24f);

        LiquidBottomTab searchTab = navigation.addTabResource(R.drawable.gauge, "搜索");
        searchTab.setIconSizeDp(24f);

        LiquidBottomTab settingsTab = navigation.addTabResource(R.drawable.bank_plus, "设置");
        settingsTab.setIconSizeDp(24f);

        // Lua: 玻璃控件.setImage(...); 玻璃控件.setImageSize(20)
        backButton.setImageResource(R.drawable.arrow_left);
        backButton.setImageSize(20);
    }

    private void configureWindow() {
        Window window = getWindow();
        if (window == null) return;

        // Edge-to-edge: draw content behind system bars (status bar & gesture nav bar)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            window.setDecorFitsSystemWindows(false);
            window.setStatusBarColor(Color.TRANSPARENT);
            window.setNavigationBarColor(Color.TRANSPARENT);
            // Light icons for system bars (dark icons on light background)
            // Guard: getInsetsController() NPEs if the DecorView is not created yet.
            WindowInsetsController controller = null;
            try {
                controller = window.getInsetsController();
            } catch (Throwable ignored) {
            }
            if (controller != null) {
                int show = WindowInsetsController.BEHAVIOR_SHOW_BARS_BY_SWIPE;
                controller.setSystemBarsBehavior(show);
                controller.setSystemBarsAppearance(
                        WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS,
                        WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS);
                controller.setSystemBarsAppearance(
                        WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,
                        WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
            }
        } else {
            window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
            window.setStatusBarColor(Color.TRANSPARENT);
            window.setNavigationBarColor(Color.TRANSPARENT);
            int visibility = View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION;
            if (Build.VERSION.SDK_INT >= 23) {
                visibility |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            }
            if (Build.VERSION.SDK_INT >= 26) {
                visibility |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            }
            window.getDecorView().setSystemUiVisibility(visibility);
        }

        // Allow layout behind display cutout (notch/punch-hole) on API 28+
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams attrs = window.getAttributes();
            attrs.layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            window.setAttributes(attrs);
        }
    }

    private View createGlassItem(final int index) {
        boolean dark = isDarkMode();
        Palette palette = md3Palettes[random.nextInt(md3Palettes.length)];

        int bgColor = dark ? palette.darkBg : palette.lightBg;
        int titleColor = dark ? palette.darkText : palette.lightText;
        int subTextColor = dark ? palette.darkSubText : palette.lightSubText;

        // The Lua version used CardView. A rounded FrameLayout is used here so this
        // MainActivity does not require an extra androidx.cardview dependency.
        FrameLayout card = new FrameLayout(this);
        GradientDrawable cardBg = new GradientDrawable();
        cardBg.setShape(GradientDrawable.RECTANGLE);
        cardBg.setCornerRadius(40f); // Lua called card.setRadius(40): pixels.
        cardBg.setColor(bgColor);
        setBackgroundCompat(card, cardBg);

        LinearLayout.LayoutParams lpCard = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT);
        lpCard.setMargins(32, 0, 32, 24); // Same raw px values as the Lua API calls.
        card.setLayoutParams(lpCard);
        card.setClickable(true);
        applySelectableForeground(card);

        LinearLayout cardContent = new LinearLayout(this);
        cardContent.setOrientation(LinearLayout.VERTICAL);
        cardContent.setPadding(32, 28, 32, 28);
        card.addView(cardContent, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT));

        LinearLayout topRow = new LinearLayout(this);
        topRow.setOrientation(LinearLayout.HORIZONTAL);
        topRow.setGravity(Gravity.CENTER_VERTICAL);

        TextView icon = new TextView(this);
        LinearLayout.LayoutParams lpIcon = new LinearLayout.LayoutParams(110, 110);
        lpIcon.setMargins(0, 0, 28, 0);
        icon.setLayoutParams(lpIcon);

        GradientDrawable iconBg = new GradientDrawable();
        iconBg.setShape(GradientDrawable.RECTANGLE);
        iconBg.setCornerRadius(30f);
        iconBg.setColor(palette.accent);
        setBackgroundCompat(icon, iconBg);
        topRow.addView(icon);

        LinearLayout textContainer = new LinearLayout(this);
        textContainer.setOrientation(LinearLayout.VERTICAL);
        LinearLayout.LayoutParams lpText = new LinearLayout.LayoutParams(
                0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        textContainer.setLayoutParams(lpText);

        TextView title = new TextView(this);
        title.setText("MD3 Card Item " + index);
        title.setTextSize(16f);
        title.setTextColor(titleColor);
        title.setTypeface(Typeface.DEFAULT_BOLD);

        TextView subtitle = new TextView(this);
        subtitle.setText("Material Design 3 Subtitle");
        subtitle.setTextSize(13f);
        subtitle.setTextColor(subTextColor);

        textContainer.addView(title);
        textContainer.addView(subtitle);
        topRow.addView(textContainer);

        int itemType = random.nextInt(3) + 1;

        if (itemType == 1) {
            LiquidToggle toggle = new LiquidToggle(this);
            toggle.setLayoutParams(new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT,
                    ViewGroup.LayoutParams.WRAP_CONTENT));
            // Lua called setChecked() inside pcall; Java port API uses setSelected().
            toggle.setSelected(random.nextBoolean(), false);
            topRow.addView(toggle);
            cardContent.addView(topRow);

        } else if (itemType == 2) {
            cardContent.addView(topRow);

            LiquidSlider slider = new LiquidSlider(this);
            LinearLayout.LayoutParams sliderLp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    ViewGroup.LayoutParams.WRAP_CONTENT);
            sliderLp.setMargins(16, 28, 16, 12);
            slider.setLayoutParams(sliderLp);

            // Lua intended random 20..90 percent. Java LiquidSlider uses 0..1 by default.
            float value = (20 + random.nextInt(71)) / 100f;
            slider.setValue(value, false);
            cardContent.addView(slider);

        } else {
            TextView menu = new TextView(this);
            menu.setText("⋮");
            menu.setTextSize(20f);
            menu.setTextColor(titleColor);
            menu.setGravity(Gravity.CENTER);
            menu.setPadding(16, 0, 16, 0);
            topRow.addView(menu);
            cardContent.addView(topRow);
        }

        card.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                Toast.makeText(MainActivity.this,
                        "点击了卡片: " + index,
                        Toast.LENGTH_SHORT).show();
            }
        });

        return card;
    }

    private boolean isDarkMode() {
        int nightModeFlags = getResources().getConfiguration().uiMode
                & Configuration.UI_MODE_NIGHT_MASK;
        return nightModeFlags == Configuration.UI_MODE_NIGHT_YES;
    }

    private void applySelectableForeground(FrameLayout view) {
        TypedArray a = obtainStyledAttributes(new int[] {
                android.R.attr.selectableItemBackground
        });
        try {
            view.setForeground(a.getDrawable(0));
        } finally {
            a.recycle();
        }
    }

    @SuppressWarnings("deprecation")
    private static void setBackgroundCompat(View view, GradientDrawable drawable) {
        if (Build.VERSION.SDK_INT >= 16) {
            view.setBackground(drawable);
        } else {
            view.setBackgroundDrawable(drawable);
        }
    }

    private int percentWidth(float fraction) {
        int width = getResources().getDisplayMetrics().widthPixels;
        return Math.round(width * fraction);
    }

    private int dp(float value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    /* ------------------------- Crash diagnostics ------------------------- */

    private void installCrashHandler() {
        final Thread.UncaughtExceptionHandler previous = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler(new Thread.UncaughtExceptionHandler() {
            @Override
            public void uncaughtException(Thread thread, Throwable throwable) {
                try {
                    writeCrashLog(throwable);
                } catch (Throwable ignored) {
                }
                if (previous != null) previous.uncaughtException(thread, throwable);
            }
        });
    }

    /** Writes the stack trace to the app's external files dir for diagnosis. */
    private void writeCrashLog(Throwable throwable) {
        try {
            File dir = getExternalFilesDir(null);
            if (dir == null) dir = getFilesDir();
            if (dir != null) {
                File out = new File(dir, "liquidglass_crash.txt");
                FileOutputStream fos = new FileOutputStream(out);
                OutputStreamWriter osw = new OutputStreamWriter(fos, "UTF-8");
                PrintWriter pw = new PrintWriter(osw);
                pw.println("Device: " + Build.MANUFACTURER + " " + Build.MODEL
                        + " (API " + Build.VERSION.SDK_INT + ")");
                pw.println("Time: " + System.currentTimeMillis());
                pw.println();
                throwable.printStackTrace(pw);
                pw.flush();
                pw.close();
            }
        } catch (Throwable ignored) {
        }
    }
}
